package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.sql.Date;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.dto.response.ResponseVenta;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.ComprobantePagoRepo;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.VentaRepo;

@Service
public class BusinessVenta {
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private static final Set<String> ESTADOS_PAGO = Set.of("PAGADO", "PENDIENTE", "ANULADO");

    // Métodos de pago admitidos. La clave es el valor normalizado (sin acentos,
    // en mayúsculas) y el valor es cómo se guarda en la base de datos.
    private static final java.util.Map<String, String> METODOS_PAGO = java.util.Map.of(
            "EFECTIVO", "Efectivo",
            "TARJETA", "Tarjeta",
            "YAPE", "Yape/Plin",
            "PLIN", "Yape/Plin",
            "YAPE/PLIN", "Yape/Plin",
            "TRANSFERENCIA", "Transferencia");

    private final VentaRepo ventaRepo;
    private final PedidoRepo pedidoRepo;
    private final DetallePedidoRepo detallePedidoRepo;
    private final BusinessComprobantePago businessComprobantePago;
    private final ComprobantePagoRepo comprobantePagoRepo;

    public BusinessVenta(
            VentaRepo ventaRepo,
            PedidoRepo pedidoRepo,
            DetallePedidoRepo detallePedidoRepo,
            BusinessComprobantePago businessComprobantePago,
            ComprobantePagoRepo comprobantePagoRepo) {
        this.ventaRepo = ventaRepo;
        this.pedidoRepo = pedidoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
        this.businessComprobantePago = businessComprobantePago;
        this.comprobantePagoRepo = comprobantePagoRepo;
    }

    private ResponseVenta mapVenta(Venta venta) {
        ResponseVenta response = new ResponseVenta();
        response.success();
        response.setIdVenta(venta.getIdVenta());
        if (venta.getPedido() != null) {
            response.setIdPedido(venta.getPedido().getIdPedido());
            response.setNumOrden(venta.getPedido().getNumOrden());
        }
        response.setFechaVenta(venta.getFechaVenta());
        response.setTotal(venta.getTotal());
        response.setMetodoPago(venta.getMetodoPago());
        response.setEstadoPago(venta.getEstadoPago());
        return response;
    }

    // INSERTAR
    @Transactional
    public ResponseVenta insert(RequestVenta request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos de la venta son obligatorios.");
        }

        if (request.getIdPedido() == null || request.getIdPedido().isBlank()) {
            throw new IllegalArgumentException("El pedido es obligatorio.");
        }

        Pedido pedido = pedidoRepo.findById(request.getIdPedido()).orElse(null);
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        Venta venta = new Venta();
        venta.setIdVenta(UUID.randomUUID().toString());
        venta.setPedido(pedido);
        // El total se calcula siempre en el backend a partir de los detalles del
        // pedido, sin confiar en el valor enviado por el cliente.
        venta.setTotal(calcularTotal(pedido));
        if (venta.getTotal() <= 0) {
            throw new IllegalArgumentException("El pedido no tiene productos con importe válido.");
        }
        venta.setFechaVenta(request.getFechaVenta() == null
                ? Date.valueOf(LocalDate.now(ZONA_LIMA))
                : Date.valueOf(request.getFechaVenta()));
        venta.setMetodoPago(normalizarMetodoPago(request.getMetodoPago()));
        venta.setEstadoPago(normalizarEstadoPago(request.getEstadoPago(), "PENDIENTE"));

        ventaRepo.save(venta);
        businessComprobantePago.emitirSiPagada(venta, request);

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta registrada correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseVenta> getAll() {
        return ventaRepo.findAll()
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseVenta getById(String id) {
        Venta venta = ventaRepo.findById(id).orElse(null);
        if (venta == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }
        return mapVenta(venta);
    }

    // BUSCAR POR ESTADO DE PAGO
    public List<ResponseVenta> searchByEstadoPago(String estadoPago) {
        return ventaRepo.findByEstadoPago(normalizarEstadoPago(estadoPago, null))
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR MÉTODO DE PAGO
    public List<ResponseVenta> searchByMetodoPago(String metodoPago) {
        return ventaRepo.findByMetodoPagoContainingIgnoreCase(metodoPago)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR RANGO DE FECHA
    public List<ResponseVenta> searchByFecha(Date desde, Date hasta) {
        return ventaRepo.findByFechaVentaBetween(desde, hasta)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR PEDIDO
    public List<ResponseVenta> searchByPedido(String idPedido) {
        return ventaRepo.findByPedido_IdPedido(idPedido)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    @Transactional
    public ResponseVenta update(String id, RequestVenta request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos de la venta son obligatorios.");
        }

        Venta venta = ventaRepo.findById(id).orElse(null);
        if (venta == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        if (comprobantePagoRepo.findByVenta_IdVenta(id).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "No se puede modificar una venta con comprobante emitido.");
        }

        if (request.getIdPedido() == null || request.getIdPedido().isBlank()) {
            throw new IllegalArgumentException("El pedido es obligatorio.");
        }

        Pedido pedido = pedidoRepo.findById(request.getIdPedido()).orElse(null);
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        venta.setPedido(pedido);
        venta.setTotal(calcularTotal(pedido));
        if (venta.getTotal() <= 0) {
            throw new IllegalArgumentException("El pedido no tiene productos con importe válido.");
        }
        if (request.getFechaVenta() != null) {
            venta.setFechaVenta(Date.valueOf(request.getFechaVenta()));
        }
        if (request.getMetodoPago() != null) {
            venta.setMetodoPago(normalizarMetodoPago(request.getMetodoPago()));
        }
        venta.setEstadoPago(normalizarEstadoPago(request.getEstadoPago(), venta.getEstadoPago()));

        ventaRepo.save(venta);
        businessComprobantePago.emitirSiPagada(venta, request);

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta actualizada correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        if (comprobantePagoRepo.findByVenta_IdVenta(id).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "No se puede eliminar una venta con comprobante emitido.");
        }
        Venta venta = ventaRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Venta no encontrada."));
        ventaRepo.delete(venta);
    }

    // Calcula el importe de la venta desde los detalles persistidos del pedido.
    private double calcularTotal(Pedido pedido) {
        List<DetallePedido> detalles = detallePedidoRepo.findByPedido_IdPedido(pedido.getIdPedido());
        if (detalles == null || detalles.isEmpty()) {
            return 0d;
        }
        BigDecimal total = detalles.stream()
                .filter(detalle -> detalle.getPrecioUnitario() != null)
                .map(detalle -> detalle.getPrecioUnitario().multiply(
                        BigDecimal.valueOf(detalle.getCantidad() == null ? 0 : detalle.getCantidad())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return total.doubleValue();
    }

    private String normalizarMetodoPago(String metodoPago) {
        if (metodoPago == null || metodoPago.isBlank()) {
            throw new IllegalArgumentException("El método de pago es obligatorio.");
        }
        String clave = Normalizer.normalize(metodoPago.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT);
        String canonico = METODOS_PAGO.get(clave);
        if (canonico == null) {
            throw new IllegalArgumentException(
                    "Método de pago no válido. Usa: Efectivo, Tarjeta, Yape/Plin o Transferencia.");
        }
        return canonico;
    }

    private String normalizarEstadoPago(String estadoPago, String porDefecto) {
        if (estadoPago == null || estadoPago.isBlank()) {
            if (porDefecto != null) {
                return porDefecto;
            }
            throw new IllegalArgumentException("El estado de pago es obligatorio.");
        }
        String valor = estadoPago.trim().toUpperCase(Locale.ROOT);
        if (!ESTADOS_PAGO.contains(valor)) {
            throw new IllegalArgumentException(
                    "Estado de pago no válido. Usa: PAGADO, PENDIENTE o ANULADO.");
        }
        return valor;
    }
}
