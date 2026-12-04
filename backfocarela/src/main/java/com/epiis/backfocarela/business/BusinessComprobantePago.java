package com.epiis.backfocarela.business;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.dto.response.ResponseComprobantePago;
import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.ComprobantePagoRepo;
import com.epiis.backfocarela.repository.DetallePedidoRepo;

@Service
public class BusinessComprobantePago {
    private static final DateTimeFormatter SERIES_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ComprobantePagoRepo comprobanteRepo;
    private final DetallePedidoRepo detallePedidoRepo;
    private final ComprobantePdfGenerator pdfGenerator;

    public BusinessComprobantePago(
            ComprobantePagoRepo comprobanteRepo,
            DetallePedidoRepo detallePedidoRepo,
            ComprobantePdfGenerator pdfGenerator) {
        this.comprobanteRepo = comprobanteRepo;
        this.detallePedidoRepo = detallePedidoRepo;
        this.pdfGenerator = pdfGenerator;
    }

    @Transactional
    public ComprobantePago emitirSiPagada(Venta venta, RequestVenta request) {
        if (venta.getEstadoPago() == null || !"PAGADO".equalsIgnoreCase(venta.getEstadoPago().trim())) {
            return null;
        }

        return comprobanteRepo.findByVenta_IdVenta(venta.getIdVenta())
                .orElseGet(() -> comprobanteRepo.save(crearComprobante(venta, request)));
    }

    @Transactional(readOnly = true)
    public List<ResponseComprobantePago> getAll() {
        return comprobanteRepo.findAll().stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public ResponseComprobantePago getByVentaId(String idVenta) {
        ComprobantePago comprobante = comprobanteRepo.findByVenta_IdVenta(idVenta)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "La venta no tiene comprobante emitido."));
        return map(comprobante);
    }

    @Transactional(readOnly = true)
    public ResponseComprobantePago getById(String idComprobante) {
        ComprobantePago comprobante = comprobanteRepo.findById(idComprobante)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "El comprobante no existe."));
        return map(comprobante);
    }

    @Transactional(readOnly = true)
    public byte[] generarPdf(String idComprobante) {
        ComprobantePago comprobante = comprobanteRepo.findById(idComprobante)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "El comprobante no existe."));
        List<DetallePedido> detalles = detallePedidoRepo
                .findByPedido_IdPedido(comprobante.getVenta().getPedido().getIdPedido());
        try {
            return pdfGenerator.generar(comprobante, detalles);
        } catch (IOException exception) {
            throw new IllegalStateException("No se pudo generar el PDF del comprobante.", exception);
        }
    }

    private ComprobantePago crearComprobante(Venta venta, RequestVenta request) {
        Pedido pedido = venta.getPedido();
        String tipo = normalizarTipo(request.getTipoComprobante());
        String nombre;
        String tipoDocumento;
        String numeroDocumento;

        switch (tipo) {
            case "TICKET":
                validarDni(request.getDniCliente());
                nombre = requerido(request.getNombreCliente(), "El nombre del cliente es obligatorio para ticket.");
                tipoDocumento = "DNI";
                numeroDocumento = request.getDniCliente().trim();
                break;
            case "FACTURA":
                validarRuc(request.getRucCliente());
                nombre = requerido(request.getRazonSocialCliente(),
                        "La razon social es obligatoria para factura.");
                tipoDocumento = "RUC";
                numeroDocumento = request.getRucCliente().trim();
                break;
            default:
                nombre = request.getNombreCliente() == null || request.getNombreCliente().isBlank()
                        ? pedido.getCliente().getNombre()
                        : request.getNombreCliente().trim();
                if (request.getDniCliente() != null && !request.getDniCliente().isBlank()) {
                    validarDni(request.getDniCliente());
                    tipoDocumento = "DNI";
                    numeroDocumento = request.getDniCliente().trim();
                } else {
                    tipoDocumento = "SIN_DOCUMENTO";
                    numeroDocumento = "-";
                }
        }

        LocalDateTime now = LocalDateTime.now();
        ComprobantePago comprobante = new ComprobantePago();
        comprobante.setIdComprobante(UUID.randomUUID().toString());
        comprobante.setNumeroComprobante(
                serie(tipo) + "-" + now.format(SERIES_DATE) + "-" + UUID.randomUUID().toString()
                        .substring(0, 8).toUpperCase(Locale.ROOT));
        comprobante.setTipoComprobante(tipo);
        comprobante.setVenta(venta);
        comprobante.setNombreCliente(nombre);
        comprobante.setTipoDocumento(tipoDocumento);
        comprobante.setNumeroDocumento(numeroDocumento);
        comprobante.setFechaEmision(now);
        return comprobante;
    }

    private String normalizarTipo(String value) {
        if (value == null || value.isBlank()) {
            return "BOLETA";
        }
        String tipo = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT);
        return switch (tipo) {
            case "TICKET", "TICKET DE VENTA" -> "TICKET";
            case "FACTURA", "FACTURA ELECTRONICA" -> "FACTURA";
            case "BOLETA", "BOLETA DE VENTA" -> "BOLETA";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Tipo de comprobante no valido.");
        };
    }

    private String serie(String tipo) {
        return switch (tipo) {
            case "TICKET" -> "T";
            case "FACTURA" -> "F";
            default -> "B";
        };
    }

    private void validarDni(String dni) {
        if (dni == null || !dni.trim().matches("\\d{8}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El DNI debe contener 8 digitos.");
        }
    }

    private void validarRuc(String ruc) {
        if (ruc == null || !ruc.trim().matches("\\d{11}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El RUC debe contener 11 digitos.");
        }
    }

    private String requerido(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private ResponseComprobantePago map(ComprobantePago comprobante) {
        ResponseComprobantePago response = new ResponseComprobantePago();
        response.setIdComprobante(comprobante.getIdComprobante());
        response.setNumeroComprobante(comprobante.getNumeroComprobante());
        response.setTipoComprobante(comprobante.getTipoComprobante());
        response.setIdVenta(comprobante.getVenta().getIdVenta());
        response.setNombreCliente(comprobante.getNombreCliente());
        response.setTipoDocumento(comprobante.getTipoDocumento());
        response.setNumeroDocumento(comprobante.getNumeroDocumento());
        response.setFechaEmision(comprobante.getFechaEmision());
        response.setTotal(comprobante.getVenta().getTotal());
        response.setUrlPdf("/comprobante/" + comprobante.getIdComprobante() + "/pdf");
        return response;
    }
}
