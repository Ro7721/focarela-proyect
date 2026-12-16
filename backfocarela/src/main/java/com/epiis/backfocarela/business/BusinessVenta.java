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
import org.springframework.context.ApplicationEventPublisher;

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
    private final ApplicationEventPublisher eventPublisher;

    public BusinessVenta(
            VentaRepo ventaRepo,
            PedidoRepo pedidoRepo,
            DetallePedidoRepo detallePedidoRepo,
            BusinessComprobantePago businessComprobantePago,
            ComprobantePagoRepo comprobantePagoRepo,
            ApplicationEventPublisher eventPublisher) {
        this.ventaRepo = ventaRepo;
        this.pedidoRepo = pedidoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
        this.businessComprobantePago = businessComprobantePago;
        this.comprobantePagoRepo = comprobantePagoRepo;
        this.eventPublisher = eventPublisher;
    }

    private ResponseVenta mapVenta(Venta venta) {
        return mapVenta(venta, comprobantePagoRepo.findByVenta_IdVenta(venta.getIdVenta()).isPresent());
    }

    private ResponseVenta mapVenta(Venta venta, boolean comprobanteDisponible) {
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
        response.setComprobanteDisponible(comprobanteDisponible);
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

        String estadoSolicitado = normalizarEstadoPago(request.getEstadoPago(), "PENDIENTE");
        // El bloqueo de la fila del pedido serializa todos los cobros de ese
        // pedido, también cuando llegan simultáneamente a distintas instancias.
        Pedido pedido = pedidoRepo.findByIdForPaymentUpdate(request.getIdPedido()).orElse(null);
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        List<Venta> ventasExistentes = ventaRepo.findByPedido_IdPedido(pedido.getIdPedido());
        if (ventasExistentes.size() > 1) {
            throw conflicto("El pedido tiene varias ventas asociadas. Solicita una revisión manual.");
        }
        if (!ventasExistentes.isEmpty()) {
            Venta existente = ventasExistentes.get(0);
            String estadoExistente = normalizarEstadoPago(existente.getEstadoPago(), "PENDIENTE");
            if ("PAGADO".equals(estadoExistente)) {
                throw conflicto("El pedido ya está pagado. No se puede registrar otro cobro.");
            }
            if ("ANULADO".equals(estadoExistente)) {
                throw conflicto("La venta está anulada. Solicita una revisión manual antes de cobrar.");
            }
            if (!"PENDIENTE".equals(estadoExistente)) {
                throw conflicto("La venta tiene un estado que requiere revisión manual.");
            }

            // Repetir el alta de una venta pendiente no crea otra fila. Si la
            // solicitud confirma el pago, se actualiza esta misma venta.
            if (!"PAGADO".equals(estadoSolicitado)) {
                ResponseVenta response = mapVenta(existente);
                response.addMessage("Ya existe una venta pendiente para este pedido.");
                return response;
            }

            existente = ventaRepo.findByIdForPaymentUpdate(existente.getIdVenta())
                    .orElseThrow(() -> conflicto("La venta dejó de estar disponible. Actualiza los datos."));
            if (comprobantePagoRepo.findByVenta_IdVenta(existente.getIdVenta()).isPresent()) {
                throw conflicto("La venta ya tiene un comprobante asociado. Solicita una revisión manual.");
            }
            aplicarDatosVenta(existente, pedido, request, estadoSolicitado, true);
            ventaRepo.save(existente);
            businessComprobantePago.emitirSiPagada(existente, request);
            publicarPagoConfirmado(pedido);

            ResponseVenta response = mapVenta(existente);
            response.addMessage("Pago registrado correctamente.");
            return response;
        }

        Venta venta = new Venta();
        venta.setIdVenta(UUID.randomUUID().toString());
        venta.setPedido(pedido);
        // El total se calcula siempre en el backend a partir de los detalles del
        // pedido, sin confiar en el valor enviado por el cliente.
        aplicarDatosVenta(venta, pedido, request, estadoSolicitado, true);

        ventaRepo.save(venta);
        businessComprobantePago.emitirSiPagada(venta, request);
        if ("PAGADO".equals(estadoSolicitado)) publicarPagoConfirmado(pedido);

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta registrada correctamente.");
        return response;
    }

    // LISTAR TODOS
    @Transactional(readOnly = true)
    public List<ResponseVenta> getAll() {
        List<Venta> ventas = ventaRepo.findAll();
        if (ventas.isEmpty()) return List.of();
        Set<String> idsVenta = ventas.stream().map(Venta::getIdVenta).collect(Collectors.toSet());
        Set<String> conComprobante = comprobantePagoRepo.findVentaIdsConComprobante(idsVenta);
        return ventas.stream().map(venta -> mapVenta(venta, conComprobante.contains(venta.getIdVenta())))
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

        if (request.getIdPedido() == null || request.getIdPedido().isBlank()) {
            throw new IllegalArgumentException("El pedido es obligatorio.");
        }

        Venta ventaInicial = ventaRepo.findById(id).orElse(null);
        if (ventaInicial == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        String idPedidoActual = ventaInicial.getPedido() == null ? null : ventaInicial.getPedido().getIdPedido();
        java.util.SortedSet<String> idsPedidosBloqueados = new java.util.TreeSet<>();
        if (idPedidoActual != null) idsPedidosBloqueados.add(idPedidoActual);
        idsPedidosBloqueados.add(request.getIdPedido());
        java.util.Map<String, Pedido> pedidosBloqueados = new java.util.HashMap<>();
        for (String idPedido : idsPedidosBloqueados) {
            pedidoRepo.findByIdForPaymentUpdate(idPedido).ifPresent(pedido -> pedidosBloqueados.put(idPedido, pedido));
        }

        // Se vuelve a leer la venta con bloqueo después de bloquear pedidos; así
        // POST y PUT respetan siempre el mismo orden de adquisición de bloqueos.
        Venta venta = ventaRepo.findByIdForPaymentUpdate(id).orElse(null);
        if (venta == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        String pedidoReal = venta.getPedido() == null ? null : venta.getPedido().getIdPedido();
        if (pedidoReal != null && !idsPedidosBloqueados.contains(pedidoReal)) {
            throw conflicto("La venta cambió durante la operación. Actualiza los datos antes de continuar.");
        }
        if (!java.util.Objects.equals(pedidoReal, request.getIdPedido())) {
            throw conflicto("No se puede reasignar una venta a otro pedido.");
        }
        Pedido pedido = pedidosBloqueados.get(request.getIdPedido());
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        String estadoSolicitado = normalizarEstadoPago(request.getEstadoPago(), venta.getEstadoPago());
        String estadoAnterior = normalizarEstadoPago(venta.getEstadoPago(), "PENDIENTE");
        if ("ANULADO".equals(estadoAnterior)) {
            throw conflicto("La venta está anulada. Solicita una revisión manual antes de modificarla.");
        }

        List<Venta> ventasDelPedido = ventaRepo.findByPedido_IdPedido(pedido.getIdPedido());
        if (ventasDelPedido.size() > 1
                || ventasDelPedido.stream().anyMatch(item -> !id.equals(item.getIdVenta()))) {
            throw conflicto("El pedido tiene varias ventas asociadas. Solicita una revisión manual.");
        }

        boolean comprobanteExiste = comprobantePagoRepo.findByVenta_IdVenta(id).isPresent();
        if ("PAGADO".equals(estadoAnterior)) {
            if (!"PAGADO".equals(estadoSolicitado)) {
                throw conflicto("No se puede cambiar el estado de una venta pagada.");
            }
            if (comprobanteExiste) {
                throw conflicto("La venta ya tiene un comprobante emitido.");
            }
            // Recuperación únicamente documental: no se modifica ni se vuelve
            // a registrar el pago, la fecha o el método de la venta.
            businessComprobantePago.emitirSiPagada(venta, request);
            ResponseVenta respuestaRecuperada = mapVenta(venta);
            respuestaRecuperada.addMessage("Comprobante recuperado para la venta pagada existente.");
            return respuestaRecuperada;
        }
        if (comprobanteExiste) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "No se puede modificar una venta con comprobante emitido.");
        }

        aplicarDatosVenta(venta, pedido, request, estadoSolicitado, false);

        ventaRepo.save(venta);
        businessComprobantePago.emitirSiPagada(venta, request);
        if (!"PAGADO".equals(estadoAnterior) && "PAGADO".equals(estadoSolicitado)) {
            publicarPagoConfirmado(pedido);
        }

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta actualizada correctamente.");
        return response;
    }

    // ELIMINAR
    @Transactional
    public void delete(String id) {
        Venta inicial = ventaRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Venta no encontrada."));
        String idPedido = inicial.getPedido().getIdPedido();
        pedidoRepo.findByIdForPaymentUpdate(idPedido);
        Venta venta = ventaRepo.findByIdForPaymentUpdate(id)
                .orElseThrow(() -> new RuntimeException("Venta no encontrada."));
        if (ventaRepo.findByPedido_IdPedido(idPedido).size() != 1) {
            throw conflicto("El pedido tiene varias ventas asociadas. Solicita una revisión manual.");
        }
        String estado = normalizarEstadoPago(venta.getEstadoPago(), "PENDIENTE");
        if ("PAGADO".equals(estado) || "ANULADO".equals(estado)) {
            throw conflicto("No se puede eliminar una venta pagada o anulada. Solicita una revisión manual.");
        }
        if (comprobantePagoRepo.findByVenta_IdVenta(id).isPresent()) {
            throw conflicto("No se puede eliminar una venta con comprobante emitido.");
        }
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

    private void aplicarDatosVenta(Venta venta, Pedido pedido, RequestVenta request,
            String estadoPago, boolean fechaPorDefecto) {
        venta.setPedido(pedido);
        venta.setTotal(calcularTotal(pedido));
        if (venta.getTotal() <= 0) {
            throw new IllegalArgumentException("El pedido no tiene productos con importe válido.");
        }
        if (request.getFechaVenta() != null) {
            venta.setFechaVenta(Date.valueOf(request.getFechaVenta()));
        } else if (fechaPorDefecto) {
            venta.setFechaVenta(Date.valueOf(LocalDate.now(ZONA_LIMA)));
        }
        if (request.getMetodoPago() != null || fechaPorDefecto) {
            venta.setMetodoPago(normalizarMetodoPago(request.getMetodoPago()));
        }
        venta.setEstadoPago(estadoPago);
    }

    private ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }

    private void publicarPagoConfirmado(Pedido pedido) {
        List<DetallePedido> detalles = detallePedidoRepo.findByPedido_IdPedido(pedido.getIdPedido());
        int cantidadItems = detalles == null ? 0 : detalles.stream()
                .map(DetallePedido::getCantidad).filter(cantidad -> cantidad != null)
                .mapToInt(Integer::intValue).sum();
        String nombreCliente = pedido.getCliente() == null ? "" : pedido.getCliente().getNombre();
        eventPublisher.publishEvent(new PedidoRealtimeEvent("pedido_actualizado",
                new PedidoRealtimeEvent.Payload(pedido.getIdPedido(), pedido.getEstado(),
                        new PedidoRealtimeEvent.Resumen(nombreCliente, cantidadItems))));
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
