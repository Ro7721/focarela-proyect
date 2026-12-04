package com.epiis.backfocarela.business;

import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponseDetallePedido;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.model.Cliente;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.ProductoRepo;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.VentaRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.ZoneId;
import java.sql.Date;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class BusinessPedido {

    private final PedidoRepo pedidoRepo;
    private final UsuarioRepo usuarioRepo;
    private final ClienteRepo clienteRepo;
    private final ProductoRepo productoRepo;
    private final DetallePedidoRepo detallePedidoRepo;
    private final VentaRepo ventaRepo;

    public BusinessPedido(PedidoRepo pedidoRepo, UsuarioRepo usuarioRepo, ClienteRepo clienteRepo,
            ProductoRepo productoRepo, DetallePedidoRepo detallePedidoRepo, VentaRepo ventaRepo) {
        this.pedidoRepo = pedidoRepo;
        this.usuarioRepo = usuarioRepo;
        this.clienteRepo = clienteRepo;
        this.productoRepo = productoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
        this.ventaRepo = ventaRepo;
    }

    private ResponseDetallePedido mapDetalle(DetallePedido detalle) {
        ResponseDetallePedido response = new ResponseDetallePedido();
        response.setIdDetalle(detalle.getIdDetalle());
        response.setIdProducto(detalle.getProducto().getIdProducto());
        response.setProductoNombre(detalle.getProducto().getNombre());
        response.setPrecioUnitario(detalle.getProducto().getPrecio());
        response.setCantidad(detalle.getCantidad());
        response.setSubtotal(detalle.getProducto().getPrecio()
                .multiply(BigDecimal.valueOf(detalle.getCantidad())));
        return response;
    }

    private ResponsePedido mapPedido(Pedido pedido) {
        ResponsePedido response = new ResponsePedido();
        response.success();
        response.setIdPedido(pedido.getIdPedido());
        response.setNumeroPedido(pedido.getNumeroPedido());
        // Registros creados antes de aplicar la restricción pueden no tener relaciones.
        // La respuesta debe seguir siendo legible para que un registro antiguo no tumbe /pedido/listar.
        response.setIdCliente(pedido.getCliente() == null ? null : pedido.getCliente().getIdCliente());
        response.setIdUsuario(pedido.getUsuario() == null ? null : pedido.getUsuario().getIdUsuario());
        response.setFecha(pedido.getFecha());
        response.setEstado(pedido.getEstado());
        response.setMetodoPago(pedido.getMetodoPago());
        response.setNota(pedido.getNota());
        response.setTipoEntrega(pedido.getTipoEntrega());

        List<ResponseDetallePedido> detalles = detallePedidoRepo
                .findByPedido_IdPedido(pedido.getIdPedido())
                .stream()
                .map(this::mapDetalle)
                .collect(Collectors.toList());

        response.setDetalles(detalles);
        BigDecimal totalDetalles = detalles.stream()
                .map(ResponseDetallePedido::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        response.setTotal(pedido.getTotal() == null || pedido.getTotal().compareTo(BigDecimal.ZERO) == 0
                ? totalDetalles : pedido.getTotal());

        return response;
    }

    private void guardarDetalles(Pedido pedido, List<RequestDetallePedido> detalles) {
        if (detalles == null) {
            return;
        }
        for (RequestDetallePedido item : detalles) {
            Producto producto = productoRepo.findById(item.getIdProducto())
                    .orElseThrow(() -> new RuntimeException("Producto no encontrado: " + item.getIdProducto()));
            if (!Boolean.TRUE.equals(producto.getEstado())) {
                throw new RuntimeException("El producto ya no está disponible: " + producto.getNombre());
            }

            DetallePedido detalle = new DetallePedido();
            detalle.setIdDetalle(UUID.randomUUID().toString());
            detalle.setPedido(pedido);
            detalle.setProducto(producto);
            detalle.setCantidad(item.getCantidad());

            detallePedidoRepo.save(detalle);
        }
    }

    @Transactional
    public ResponsePedido insert(RequestPedido request) {
        Pedido pedido = new Pedido();
        pedido.setIdPedido(UUID.randomUUID().toString());

        Cliente cliente = clienteRepo.findById(request.getIdCliente())
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado"));
        Usuario usuario = request.getIdUsuario() == null || request.getIdUsuario().isBlank()
                ? null : usuarioRepo.findById(request.getIdUsuario())
                        .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        pedido.setCliente(cliente);
        pedido.setUsuario(usuario);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado(request.getEstado());
        pedido.setMetodoPago(request.getMetodoPago());
        pedido.setNota(request.getNota());
        pedido.setTipoEntrega(request.getTipoEntrega());

        pedidoRepo.save(pedido);

        guardarDetalles(pedido, request.getDetalles());

        pedido.setTotal(calcularTotal(pedido.getIdPedido()));
        pedidoRepo.saveAndFlush(pedido);
        pedido.setNumeroPedido(pedidoRepo.obtenerNumeroPedido(pedido.getIdPedido()));
        verificarNumeroPedido(pedido);

        registrarVentaSiCompletado(pedido);

        ResponsePedido response = mapPedido(pedido);
        response.addMessage("Pedido registrado correctamente.");
        return response;
    }

    @Transactional
    public ResponsePedido insertPublico(RequestPedidoPublico request) {
        Cliente cliente = new Cliente();
        cliente.setIdCliente(UUID.randomUUID().toString());
        cliente.setNombre(request.getNombre().trim());
        cliente.setTelefono(request.getTelefono().trim());
        cliente.setCorreo(request.getCorreo() == null || request.getCorreo().isBlank() ? null : request.getCorreo().trim());
        cliente.setDireccion(request.getDireccion().trim());
        cliente.setReferencia(request.getReferencia() == null ? null : request.getReferencia().trim());
        clienteRepo.save(cliente);

        Pedido pedido = new Pedido();
        pedido.setIdPedido(UUID.randomUUID().toString());
        pedido.setCliente(cliente);
        pedido.setUsuario(null);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado("Pendiente");
        pedido.setTipoEntrega("Delivery");
        pedido.setNota(request.getNota() == null ? null : request.getNota().trim());
        pedidoRepo.save(pedido);

        guardarDetalles(pedido, request.getDetalles());
        pedido.setTotal(calcularTotal(pedido.getIdPedido()));
        pedidoRepo.saveAndFlush(pedido);
        pedido.setNumeroPedido(pedidoRepo.obtenerNumeroPedido(pedido.getIdPedido()));
        verificarNumeroPedido(pedido);

        ResponsePedido response = mapPedido(pedido);
        response.addMessage("Pedido registrado correctamente.");
        return response;
    }

    public List<ResponsePedido> getAll() {
        return pedidoRepo.findAll()
                .stream()
                .map(this::mapPedido)
                .collect(Collectors.toList());
    }

    public ResponsePedido getById(String id) {
        Pedido pedido = pedidoRepo.findById(id).orElse(null);
        if (pedido == null) {
            ResponsePedido response = new ResponsePedido();
            response.error();
            response.addMessage("El pedido no existe");
            return response;
        }
        return mapPedido(pedido);
    }

    @Transactional
    public ResponsePedido update(String id, RequestPedido request) {
        Pedido pedido = pedidoRepo.findById(id).orElse(null);
        if (pedido == null) {
            ResponsePedido response = new ResponsePedido();
            response.error();
            response.addMessage("El pedido no existe");
            return response;
        }

        Cliente cliente = clienteRepo.findById(request.getIdCliente())
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado"));
        Usuario usuario = request.getIdUsuario() == null || request.getIdUsuario().isBlank()
                ? pedido.getUsuario() : usuarioRepo.findById(request.getIdUsuario())
                        .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        pedido.setCliente(cliente);
        pedido.setUsuario(usuario);
        pedido.setEstado(request.getEstado());
        pedido.setMetodoPago(request.getMetodoPago());
        pedido.setNota(request.getNota());
        pedido.setTipoEntrega(request.getTipoEntrega());

        pedidoRepo.save(pedido);

        // Si vienen detalles nuevos, se reemplazan los anteriores
        if (request.getDetalles() != null) {
            detallePedidoRepo.deleteByPedido_IdPedido(pedido.getIdPedido());
            guardarDetalles(pedido, request.getDetalles());
            pedido.setTotal(calcularTotal(pedido.getIdPedido()));
        }

        registrarVentaSiCompletado(pedido);

        ResponsePedido response = mapPedido(pedido);
        response.addMessage("Pedido actualizado correctamente.");
        return response;
    }

    private BigDecimal calcularTotal(String idPedido) {
        return detallePedidoRepo.findByPedido_IdPedido(idPedido).stream()
                .map(d -> d.getProducto().getPrecio().multiply(BigDecimal.valueOf(d.getCantidad())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private void verificarNumeroPedido(Pedido pedido) {
        if (pedido.getNumeroPedido() == null) {
            throw new IllegalStateException("La base de datos no generó el número visible del pedido. Ejecuta la migración de numeroPedido.");
        }
    }

    @Transactional
    public ResponsePedido updateEstado(String id, String estado) {
        Pedido pedido = pedidoRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("El pedido no existe"));
        pedido.setEstado(estado);
        Pedido guardado = pedidoRepo.saveAndFlush(pedido);
        registrarVentaSiCompletado(guardado);
        ResponsePedido response = mapPedido(guardado);
        response.addMessage("Estado del pedido actualizado correctamente.");
        return response;
    }

    @Transactional(readOnly = true)
    public ResponsePedido consultarPublico(String numeroPedido, String telefono) {
        String soloNumero = numeroPedido == null ? "" : numeroPedido.trim().replaceFirst("(?i)^PED-", "");
        Pedido pedido = null;
        try {
            long valor = Long.parseLong(soloNumero);
            pedido = pedidoRepo.findByNumeroPedido(valor).orElse(null);
        } catch (NumberFormatException ignored) {
            // Responder igual que para teléfono/código no coincidente, sin filtrar si existe.
        }
        if (pedido == null || pedido.getCliente() == null
                || !telefono.equals(pedido.getCliente().getTelefono())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "No encontramos un pedido que coincida con esos datos.");
        }
        return mapPedido(pedido);
    }

    private void registrarVentaSiCompletado(Pedido pedido) {
        if (!"entregado".equalsIgnoreCase(pedido.getEstado())
                || ventaRepo.existsByPedido_IdPedido(pedido.getIdPedido())) {
            return;
        }
        BigDecimal total = pedido.getTotal() == null || pedido.getTotal().compareTo(BigDecimal.ZERO) <= 0
                ? calcularTotal(pedido.getIdPedido()) : pedido.getTotal();
        Venta venta = new Venta();
        venta.setIdVenta(UUID.randomUUID().toString());
        venta.setPedido(pedido);
        venta.setFechaVenta(Date.valueOf(LocalDate.now(ZoneId.of("America/Lima"))));
        venta.setTotal(total.doubleValue());
        venta.setMetodoPago(pedido.getMetodoPago() == null || pedido.getMetodoPago().isBlank()
                ? "Efectivo" : pedido.getMetodoPago());
        venta.setEstadoPago("PAGADO");
        ventaRepo.save(venta);
    }

    @Transactional
    public void delete(String id) {
        Pedido pedido = pedidoRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado"));
        detallePedidoRepo.deleteByPedido_IdPedido(id);
        pedidoRepo.delete(pedido);
    }
}
