package com.epiis.backfocarela.business;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.response.ResponseDetallePedido;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.Cliente;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.repository.VentaRepo;

@Service
public class BusinessPedido {
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private static final Set<String> ESTADOS = Set.of(
            "Pendiente", "En cocina", "Listo", "Entregado");

    private final PedidoRepo pedidoRepo;
    private final UsuarioRepo usuarioRepo;
    private final ClienteRepo clienteRepo;
    private final PedidoWriter pedidoWriter;
    private final PedidoMapper pedidoMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final VentaRepo ventaRepo;

    public BusinessPedido(
            PedidoRepo pedidoRepo,
            UsuarioRepo usuarioRepo,
            ClienteRepo clienteRepo,
            PedidoWriter pedidoWriter,
            PedidoMapper pedidoMapper,
            ApplicationEventPublisher eventPublisher,
            VentaRepo ventaRepo) {

        this.pedidoRepo = pedidoRepo;
        this.usuarioRepo = usuarioRepo;
        this.clienteRepo = clienteRepo;
        this.pedidoWriter = pedidoWriter;
        this.pedidoMapper = pedidoMapper;
        this.eventPublisher = eventPublisher;
        this.ventaRepo = ventaRepo;
    }

    // INSERTAR PEDIDO
    @Transactional
    public ResponsePedido insert(RequestPedido request) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos del pedido son obligatorios.");
        }
        if (esVacio(request.getIdCliente()) || esVacio(request.getIdUsuario())) {
            throw new IllegalArgumentException("El cliente y el usuario son obligatorios.");
        }

        validarTexto(request.getReferencia(), 200, "La referencia no debe superar los 200 caracteres.");
        validarTexto(request.getTipoEntrega(), 30, "El tipo de entrega no debe superar los 30 caracteres.");
        validarTexto(request.getMetodoPago(), 50, "El método de pago no debe superar los 50 caracteres.");

        Cliente cliente = clienteRepo.findById(request.getIdCliente())
                .orElseThrow(() -> new IllegalArgumentException("Cliente no encontrado."));

        Usuario usuario = usuarioRepo.findById(request.getIdUsuario())
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));

        LocalDateTime fechaActual = LocalDateTime.now(ZONA_LIMA);

        Pedido pedido = new Pedido();
        pedido.setIdPedido(UUID.randomUUID().toString());
        pedido.setCliente(cliente);
        pedido.setUsuario(usuario);
        pedido.setFecha(fechaActual);
        pedido.setEstado(normalizarEstado(request.getEstado(), "Pendiente"));
        pedido.setTipoEntrega(limpiar(request.getTipoEntrega()));
        pedido.setMetodoPago(limpiar(request.getMetodoPago()));
        pedido.setReferencia(limpiar(request.getReferencia()));
        pedido.setNumOrden(pedidoWriter.generarNumOrden(fechaActual.toLocalDate()));

        pedidoRepo.save(pedido);
        pedidoWriter.guardarDetalles(pedido, request.getDetalles());

        ResponsePedido response = pedidoMapper.map(pedido);
        int cantidadItems = response.getDetalles().stream()
                .map(ResponseDetallePedido::getCantidad)
                .filter(cantidad -> cantidad != null)
                .mapToInt(Integer::intValue).sum();
        eventPublisher.publishEvent(new PedidoRealtimeEvent("pedido_creado",
                new PedidoRealtimeEvent.Payload(pedido.getIdPedido(), pedido.getEstado(),
                        new PedidoRealtimeEvent.Resumen(pedido.getCliente().getNombre(), cantidadItems))));
        response.addMessage("Pedido registrado correctamente.");
        return response;
    }

    // LISTAR PEDIDOS
    public List<ResponsePedido> getAll() {
        return pedidoMapper.listarTodos();
    }

    // BUSCAR PEDIDO POR ID
    public ResponsePedido getById(String id) {
        Pedido pedido = pedidoRepo.findById(id).orElse(null);
        if (pedido == null) {
            ResponsePedido response = new ResponsePedido();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }
        return pedidoMapper.map(pedido);
    }

    // ACTUALIZAR PEDIDO
    @Transactional
    public ResponsePedido update(String id, RequestPedido request) {
        // Compartir el bloqueo del pedido con el flujo de cobro evita una
        // carrera entre confirmar el pago y entregar el pedido.
        Pedido pedido = pedidoRepo.findByIdForPaymentUpdate(id).orElse(null);
        if (pedido == null) {
            ResponsePedido response = new ResponsePedido();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }
        if (request == null) {
            throw new IllegalArgumentException("Los datos del pedido son obligatorios.");
        }

        String estadoActual = pedido.getEstado();
        String estadoSolicitado = esVacio(request.getEstado())
                ? estadoActual
                : normalizarEstado(request.getEstado(), estadoActual);

        String rol = rolActual();
        validarTransicion(estadoActual, estadoSolicitado, rol);
        if (!"Entregado".equals(estadoActual) && "Entregado".equals(estadoSolicitado)) {
            validarPagoParaEntrega(id);
        }
        if ("COCINA".equals(rol) && (request.getDetalles() != null
                || !esVacio(request.getIdCliente()) || !esVacio(request.getIdUsuario())
                || request.getTipoEntrega() != null || request.getMetodoPago() != null
                || request.getReferencia() != null)) {
            throw new AccessDeniedException("Cocina solo puede cambiar el estado de preparación del pedido.");
        }
        validarTexto(request.getReferencia(), 200, "La referencia no debe superar los 200 caracteres.");
        validarTexto(request.getTipoEntrega(), 30, "El tipo de entrega no debe superar los 30 caracteres.");
        validarTexto(request.getMetodoPago(), 50, "El método de pago no debe superar los 50 caracteres.");

        if (!esVacio(request.getIdCliente())) {
            Cliente cliente = clienteRepo.findById(request.getIdCliente())
                    .orElseThrow(() -> new IllegalArgumentException("Cliente no encontrado."));
            pedido.setCliente(cliente);
        }
        if (!esVacio(request.getIdUsuario())) {
            Usuario usuario = usuarioRepo.findById(request.getIdUsuario())
                    .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));
            pedido.setUsuario(usuario);
        }

        pedido.setEstado(estadoSolicitado);
        if (request.getTipoEntrega() != null) {
            pedido.setTipoEntrega(limpiar(request.getTipoEntrega()));
        }
        if (request.getMetodoPago() != null) {
            pedido.setMetodoPago(limpiar(request.getMetodoPago()));
        }
        if (request.getReferencia() != null) {
            pedido.setReferencia(limpiar(request.getReferencia()));
        }

        pedidoRepo.save(pedido);

        if (request.getDetalles() != null) {
            pedidoWriter.guardarDetalles(pedido, request.getDetalles());
        }

        ResponsePedido response = pedidoMapper.map(pedido);
        if (!estadoActual.equals(estadoSolicitado)) {
            int cantidadItems = response.getDetalles().stream()
                    .map(ResponseDetallePedido::getCantidad)
                    .filter(cantidad -> cantidad != null)
                    .mapToInt(Integer::intValue).sum();
            String nombreCliente = pedido.getCliente() == null ? "" : pedido.getCliente().getNombre();
            eventPublisher.publishEvent(new PedidoRealtimeEvent("pedido_actualizado",
                    new PedidoRealtimeEvent.Payload(pedido.getIdPedido(), pedido.getEstado(),
                            new PedidoRealtimeEvent.Resumen(nombreCliente, cantidadItems))));
        }
        response.addMessage("Pedido actualizado correctamente.");
        return response;
    }

    // ELIMINAR PEDIDO
    @Transactional
    public void delete(String id) {
        String rol = rolActual();
        if (!"ADMIN".equals(rol)) {
            throw new AccessDeniedException("Solo ADMIN puede eliminar pedidos.");
        }

        Pedido pedido = pedidoRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Pedido no encontrado."));

        pedidoWriter.eliminarDetalles(id);
        pedidoRepo.delete(pedido);
    }

    private void validarTransicion(String actual, String siguiente, String rol) {
        if (actual == null || actual.equals(siguiente)) {
            return;
        }
        if (!ESTADOS.contains(siguiente)) {
            throw new IllegalArgumentException("Estado de pedido no válido.");
        }
        boolean permitida = switch (rol) {
            case "ADMIN" -> true;
            case "COCINA" -> ("Pendiente".equals(actual) && "En cocina".equals(siguiente))
                    || ("En cocina".equals(actual) && "Listo".equals(siguiente));
            case "CAJERO" -> "Listo".equals(actual) && "Entregado".equals(siguiente);
            default -> false;
        };
        if (!permitida) {
            throw new AccessDeniedException(
                    "El rol " + rol + " no puede pasar un pedido de '" + actual + "' a '" + siguiente + "'.");
        }
    }

    private void validarPagoParaEntrega(String idPedido) {
        List<com.epiis.backfocarela.model.Venta> ventas = ventaRepo.findByPedido_IdPedido(idPedido);
        if (ventas.size() != 1 || !"PAGADO".equalsIgnoreCase(ventas.get(0).getEstadoPago())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede entregar el pedido: debe tener una única venta pagada. Si hay ventas duplicadas o anuladas, solicita revisión manual.");
        }
    }

    private String rolActual() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Se requiere autenticación para cambiar el estado del pedido.");
        }
        return authentication.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring("ROLE_".length()))
                .filter(role -> Set.of("ADMIN", "CAJERO", "COCINA").contains(role))
                .findFirst()
                .orElseThrow(() -> new AccessDeniedException("Rol sin permiso para modificar pedidos."));
    }

    private String normalizarEstado(String estado, String porDefecto) {
        if (esVacio(estado)) {
            return porDefecto;
        }
        String valor = estado.trim();
        for (String candidato : ESTADOS) {
            if (candidato.equalsIgnoreCase(valor)) {
                return candidato;
            }
        }
        throw new IllegalArgumentException(
                "Estado de pedido no válido. Usa: Pendiente, En cocina, Listo o Entregado.");
    }

    private void validarTexto(String valor, int maximo, String mensaje) {
        if (valor != null && valor.trim().length() > maximo) {
            throw new IllegalArgumentException(mensaje);
        }
    }

    private String limpiar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    private boolean esVacio(String valor) {
        return valor == null || valor.isBlank();
    }
}
