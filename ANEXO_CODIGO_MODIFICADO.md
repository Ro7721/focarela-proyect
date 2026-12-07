# Anexo: código completo modificado

Este anexo contiene el código íntegro de todos los archivos modificados o creados durante la auditoría. Se generó automáticamente desde el árbol de trabajo para garantizar que coincida con el estado final del proyecto.

Total de archivos incluidos: **51**.

## Índice de archivos

- `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessPedido.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessProducto.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessUsuario.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessVenta.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/exception/GlobalExceptionHandler.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/repository/UsuarioRepo.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/security/CustomUserDetailsService.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/security/JwtAuthenticationFilter.java`
- `backfocarela/src/main/java/com/epiis/backfocarela/security/SecurityConfig.java`
- `backfocarela/src/main/resources/application.properties`
- `data-base.sql`
- `front-jose/public/index.html`
- `front-jose/public/manifest.json`
- `front-jose/README.md`
- `front-jose/src/api/caja/apicaja.js`
- `front-jose/src/api/categoriagasto/apicategoriagasto.js`
- `front-jose/src/api/categoriap/apicategoriap.js`
- `front-jose/src/api/cliente/apicliente.js`
- `front-jose/src/api/createResource.js`
- `front-jose/src/api/gasto/apigasto.js`
- `front-jose/src/api/inventario/apiinventario.js`
- `front-jose/src/api/pedido/apipedido.js`
- `front-jose/src/api/producto/apiproducto.js`
- `front-jose/src/api/usuario/apiusuario.js`
- `front-jose/src/api/venta/apiventa.js`
- `front-jose/src/App.js`
- `front-jose/src/components/Sidebar.css`
- `front-jose/src/components/Sidebar.js`
- `front-jose/src/components/Topbar.js`
- `front-jose/src/config/navigation.js`
- `front-jose/src/config/navigation.test.js`
- `front-jose/src/hooks/useDialogA11y.ts`
- `front-jose/src/index.css`
- `front-jose/src/index.js`
- `front-jose/src/page/home/components/CartDrawer.tsx`
- `front-jose/src/page/home/components/CartItem.tsx`
- `front-jose/src/page/home/components/CategoryFilter.tsx`
- `front-jose/src/page/home/components/CheckoutModal.tsx`
- `front-jose/src/page/home/components/Footer.tsx`
- `front-jose/src/page/home/components/Hero.tsx`
- `front-jose/src/page/home/components/OrdersModal.tsx`
- `front-jose/src/page/home/components/OrderSuccessModal.tsx`
- `front-jose/src/page/home/components/ProductCard.tsx`
- `front-jose/src/page/home/components/ProductGrid.tsx`
- `front-jose/src/page/home/home.tsx`
- `front-jose/src/pages/Pedidos/Pedidos.js`
- `front-jose/src/pages/Usuarios/Usuarios.js`
- `front-jose/src/utils/errors.js`
- `front-jose/src/utils/format.js`
- `front-jose/src/utils/router.js`
- `front-jose/src/utils/validation.ts`

## `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessPedido.java`

``java
package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.response.ResponseDetallePedido;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.Cliente;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.ProductoRepo;
import com.epiis.backfocarela.repository.UsuarioRepo;

@Service
public class BusinessPedido {
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private static final Set<String> ESTADOS = Set.of(
            "Pendiente", "En cocina", "Listo", "Entregado");

    // Transiciones permitidas. Un pedido solo avanza en el flujo de cocina y
    // puede conservar su estado al editar sus datos.
    private static final Map<String, Set<String>> TRANSICIONES = Map.of(
            "Pendiente", Set.of("Pendiente", "En cocina"),
            "En cocina", Set.of("En cocina", "Listo"),
            "Listo", Set.of("Listo", "Entregado"),
            "Entregado", Set.of("Entregado"));

    private final PedidoRepo pedidoRepo;
    private final UsuarioRepo usuarioRepo;
    private final ClienteRepo clienteRepo;
    private final ProductoRepo productoRepo;
    private final DetallePedidoRepo detallePedidoRepo;

    public BusinessPedido(
            PedidoRepo pedidoRepo,
            UsuarioRepo usuarioRepo,
            ClienteRepo clienteRepo,
            ProductoRepo productoRepo,
            DetallePedidoRepo detallePedidoRepo) {

        this.pedidoRepo = pedidoRepo;
        this.usuarioRepo = usuarioRepo;
        this.clienteRepo = clienteRepo;
        this.productoRepo = productoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
    }

    // MAPEAR DETALLE
    private ResponseDetallePedido mapDetalle(DetallePedido detalle) {
        ResponseDetallePedido response = new ResponseDetallePedido();

        BigDecimal precioUnitario = detalle.getPrecioUnitario() == null
                ? BigDecimal.ZERO
                : detalle.getPrecioUnitario();

        response.setIdDetalle(detalle.getIdDetalle());
        response.setIdProducto(detalle.getProducto().getIdProducto());
        response.setProductoNombre(detalle.getProducto().getNombre());
        response.setPrecioUnitario(precioUnitario);
        response.setCantidad(detalle.getCantidad());
        response.setSubtotal(precioUnitario.multiply(
                BigDecimal.valueOf(detalle.getCantidad() == null ? 0 : detalle.getCantidad())));

        return response;
    }

    // MAPEAR PEDIDO
    private ResponsePedido mapPedido(Pedido pedido) {
        ResponsePedido response = new ResponsePedido();

        response.success();
        response.setIdPedido(pedido.getIdPedido());
        response.setIdCliente(pedido.getCliente() == null ? null : pedido.getCliente().getIdCliente());
        response.setIdUsuario(pedido.getUsuario() == null ? null : pedido.getUsuario().getIdUsuario());
        response.setFecha(pedido.getFecha());
        response.setEstado(pedido.getEstado());
        response.setTipoEntrega(pedido.getTipoEntrega());
        response.setMetodoPago(pedido.getMetodoPago());
        response.setReferencia(pedido.getReferencia());
        response.setNumOrden(pedido.getNumOrden());

        List<ResponseDetallePedido> detalles = detallePedidoRepo
                .findByPedido_IdPedido(pedido.getIdPedido())
                .stream()
                .map(this::mapDetalle)
                .collect(Collectors.toList());

        response.setDetalles(detalles);
        response.setTotal(detalles.stream()
                .map(ResponseDetallePedido::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add));

        return response;
    }

    // GUARDAR DETALLES
    private void guardarDetalles(Pedido pedido, List<RequestDetallePedido> detalles) {
        if (detalles == null || detalles.isEmpty()) {
            throw new IllegalArgumentException("El pedido debe incluir al menos un producto.");
        }

        for (RequestDetallePedido item : detalles) {
            if (item == null || item.getIdProducto() == null || item.getIdProducto().isBlank()) {
                throw new IllegalArgumentException("Todos los detalles deben indicar un producto.");
            }
            if (item.getCantidad() == null || item.getCantidad() <= 0) {
                throw new IllegalArgumentException("La cantidad de cada producto debe ser mayor que cero.");
            }

            Producto producto = productoRepo.findById(item.getIdProducto())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Producto no encontrado: " + item.getIdProducto()));

            if (Boolean.FALSE.equals(producto.getEstado())) {
                throw new IllegalArgumentException(
                        "El producto " + producto.getNombre() + " no está disponible.");
            }
            if (producto.getPrecio() == null || producto.getPrecio().signum() < 0) {
                throw new IllegalArgumentException(
                        "El producto " + producto.getNombre() + " no tiene un precio válido.");
            }

            DetallePedido detalle = new DetallePedido();
            detalle.setIdDetalle(UUID.randomUUID().toString());
            detalle.setPedido(pedido);
            detalle.setProducto(producto);
            detalle.setCantidad(item.getCantidad());
            // El precio siempre se toma del backend para evitar manipulación del cliente.
            detalle.setPrecioUnitario(producto.getPrecio());

            detallePedidoRepo.save(detalle);
        }
    }

    // GENERAR NUMERO DE ORDEN DIARIO
    private Integer generarNumOrden(LocalDate fecha) {
        pedidoRepo.incrementarCorrelativoDiario(fecha);

        Integer numero = pedidoRepo.obtenerCorrelativoDiario(fecha);
        if (numero == null) {
            throw new IllegalStateException("No se pudo generar el número de orden.");
        }
        return numero;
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
        pedido.setNumOrden(generarNumOrden(fechaActual.toLocalDate()));

        pedidoRepo.save(pedido);
        guardarDetalles(pedido, request.getDetalles());

        ResponsePedido response = mapPedido(pedido);
        response.addMessage("Pedido registrado correctamente.");
        return response;
    }

    // LISTAR PEDIDOS
    public List<ResponsePedido> getAll() {
        return pedidoRepo.findAll()
                .stream()
                .map(this::mapPedido)
                .collect(Collectors.toList());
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
        return mapPedido(pedido);
    }

    // ACTUALIZAR PEDIDO
    @Transactional
    public ResponsePedido update(String id, RequestPedido request) {
        Pedido pedido = pedidoRepo.findById(id).orElse(null);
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

        validarTransicion(estadoActual, estadoSolicitado);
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
            detallePedidoRepo.deleteByPedido_IdPedido(pedido.getIdPedido());
            guardarDetalles(pedido, request.getDetalles());
        }

        ResponsePedido response = mapPedido(pedido);
        response.addMessage("Pedido actualizado correctamente.");
        return response;
    }

    // ELIMINAR PEDIDO
    @Transactional
    public void delete(String id) {
        Pedido pedido = pedidoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Pedido no encontrado."));

        detallePedidoRepo.deleteByPedido_IdPedido(id);
        pedidoRepo.delete(pedido);
    }

    private void validarTransicion(String actual, String siguiente) {
        if (actual == null || actual.equals(siguiente)) {
            return;
        }
        Set<String> permitidos = TRANSICIONES.getOrDefault(actual, ESTADOS);
        if (!permitidos.contains(siguiente)) {
            throw new IllegalArgumentException(
                    "No se puede pasar un pedido de '" + actual + "' a '" + siguiente + "'.");
        }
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
````

## `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessProducto.java`

``java
package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestProducto;
import com.epiis.backfocarela.dto.response.ResponseProducto;
import com.epiis.backfocarela.message.GenericResponse;
import com.epiis.backfocarela.model.Categoria;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.repository.CategoriaRepo;
import com.epiis.backfocarela.repository.ProductoRepo;

@Service
public class BusinessProducto {
    private final ProductoRepo productoRepo;
    private final CategoriaRepo categoriaRepo;

    public BusinessProducto(ProductoRepo productoRepo, CategoriaRepo categoriaRepo) {
        this.productoRepo = productoRepo;
        this.categoriaRepo = categoriaRepo;
    }

    // INSERTAR
    public ResponseProducto insert(RequestProducto request) {
        if (request == null || esVacio(request.getNombre())) {
            return error("El nombre del producto es obligatorio.");
        }
        if (request.getPrecio() == null || request.getPrecio().compareTo(BigDecimal.ZERO) < 0) {
            return error("El precio del producto debe ser mayor o igual a cero.");
        }

        Categoria categoria = categoriaRepo.findById(request.getIdCategoria()).orElse(null);
        if (categoria == null) {
            return error("La categoría no existe.");
        }

        Producto producto = new Producto();
        producto.setIdProducto(UUID.randomUUID().toString());
        producto.setCategoria(categoria);
        producto.setNombre(request.getNombre().trim());
        producto.setDescripcion(request.getDescripcion());
        producto.setPrecio(request.getPrecio());
        producto.setImagen(request.getImagen());
        producto.setEstado(request.getEstado() == null ? Boolean.TRUE : request.getEstado());

        productoRepo.save(producto);
        return mapProducto(producto);
    }

    public ResponseProducto mapProducto(Producto producto) {
        ResponseProducto response = new ResponseProducto();
        response.success();

        response.setIdProducto(producto.getIdProducto());
        if (producto.getCategoria() != null) {
            response.setIdCategoria(producto.getCategoria().getIdCategoria());
            response.setCategoriaNombre(producto.getCategoria().getNombre());
        }
        response.setNombre(producto.getNombre());
        response.setDescripcion(producto.getDescripcion());
        response.setPrecio(producto.getPrecio());
        response.setImagen(producto.getImagen());
        response.setEstado(producto.getEstado());

        return response;
    }

    public List<ResponseProducto> getAll() {
        return productoRepo.findAll()
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public ResponseProducto getById(String id) {
        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));
        return mapProducto(producto);
    }

    public List<ResponseProducto> search(String nombre) {
        return productoRepo.findByNombreContainingIgnoreCase(nombre)
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public List<ResponseProducto> getByCategoria(String idCategoria) {
        return productoRepo.findByCategoria_IdCategoria(idCategoria)
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public ResponseProducto update(String id, RequestProducto request) {
        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));

        if (request == null || esVacio(request.getNombre())) {
            return error("El nombre del producto es obligatorio.");
        }
        if (request.getPrecio() == null || request.getPrecio().compareTo(BigDecimal.ZERO) < 0) {
            return error("El precio del producto debe ser mayor o igual a cero.");
        }

        Categoria categoria = categoriaRepo.findById(request.getIdCategoria())
                .orElseThrow(() -> new IllegalArgumentException("La categoría no existe."));

        producto.setCategoria(categoria);
        producto.setNombre(request.getNombre().trim());
        producto.setDescripcion(request.getDescripcion());
        producto.setPrecio(request.getPrecio());
        producto.setImagen(request.getImagen());
        producto.setEstado(request.getEstado() == null ? producto.getEstado() : request.getEstado());

        productoRepo.save(producto);
        return mapProducto(producto);
    }

    // FR17: baja lógica e idempotente del catálogo.
    public GenericResponse delete(String id) {
        GenericResponse response = new GenericResponse();

        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));

        boolean yaInactivo = Boolean.FALSE.equals(producto.getEstado());

        producto.setEstado(false);
        productoRepo.save(producto);

        response.success();
        response.addMessage(yaInactivo
                ? "El producto ya se encuentra en baja lógica."
                : "Producto eliminado correctamente.");
        return response;
    }

    private boolean esVacio(String valor) {
        return valor == null || valor.isBlank();
    }

    private ResponseProducto error(String mensaje) {
        ResponseProducto response = new ResponseProducto();
        response.error();
        response.addMessage(mensaje);
        return response;
    }
}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessUsuario.java`

``java
package com.epiis.backfocarela.business;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestLogin;
import com.epiis.backfocarela.dto.request.RequestUsuario;
import com.epiis.backfocarela.dto.response.ResponseUsuario;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.security.JwtService;
import com.epiis.backfocarela.security.PasswordEncryptor;

@Service
public class BusinessUsuario {
    private static final Pattern CORREO_VALIDO =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Set<String> ROLES_VALIDOS =
            Set.of("ADMIN", "CAJERO", "COCINA");
    private static final int PASSWORD_MINIMA = 8;

    private final UsuarioRepo usuarioRepo;
    private final PasswordEncryptor passwordEncryptor;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public BusinessUsuario(
            UsuarioRepo usuarioRepo,
            PasswordEncryptor passwordEncryptor,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {

        this.usuarioRepo = usuarioRepo;
        this.passwordEncryptor = passwordEncryptor;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public ResponseUsuario mapUsuario(Usuario usuario) {
        ResponseUsuario response = new ResponseUsuario();
        response.setIdUsuario(usuario.getIdUsuario());
        response.setNombre(usuario.getNombre());
        response.setApellido(usuario.getApellido());
        response.setCorreo(usuario.getCorreo());
        response.setRol(usuario.getRol());
        response.setEstado(usuario.getEstado());
        return response;
    }

    // INSERTAR
    public ResponseUsuario insert(RequestUsuario request) {
        validar(request, true);
        String correo = normalizarCorreo(request.getCorreo());

        if (usuarioRepo.existsByCorreoIgnoreCase(correo)) {
            return error("El correo ya está registrado.");
        }

        Usuario usuario = new Usuario();
        usuario.setIdUsuario(UUID.randomUUID().toString());
        usuario.setNombre(request.getNombre().trim());
        usuario.setApellido(request.getApellido().trim());
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncryptor.encrypt(request.getPassword()));
        usuario.setRol(normalizarRol(request.getRol()));
        usuario.setEstado(request.getEstado() == null ? Boolean.TRUE : request.getEstado());
        usuario.setFechaCreacion(LocalDate.now());

        usuarioRepo.save(usuario);

        ResponseUsuario response = mapUsuario(usuario);
        response.success();
        response.addMessage("Usuario registrado correctamente.");
        return response;
    }

    // LISTAR
    public List<ResponseUsuario> getAll() {
        return usuarioRepo.findAll()
                .stream()
                .map(this::mapUsuario)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseUsuario getById(String id) {
        Usuario usuario = usuarioRepo.findById(id).orElse(null);
        if (usuario == null) {
            return error("El usuario no existe.");
        }
        return mapUsuario(usuario);
    }

    // BUSCAR POR NOMBRE
    public List<ResponseUsuario> search(String nombre) {
        return usuarioRepo.findByNombreContainingIgnoreCase(nombre)
                .stream()
                .map(this::mapUsuario)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseUsuario update(String id, RequestUsuario request) {
        Usuario usuario = usuarioRepo.findById(id).orElse(null);
        if (usuario == null) {
            return error("El usuario no existe.");
        }

        validar(request, false);
        String correo = normalizarCorreo(request.getCorreo());

        usuarioRepo.findByCorreoIgnoreCase(correo)
                .filter(otro -> !otro.getIdUsuario().equals(usuario.getIdUsuario()))
                .ifPresent(otro -> {
                    throw new IllegalArgumentException("El correo ya está registrado por otro usuario.");
                });

        usuario.setNombre(request.getNombre().trim());
        usuario.setApellido(request.getApellido().trim());
        usuario.setCorreo(correo);
        usuario.setRol(normalizarRol(request.getRol()));
        usuario.setEstado(request.getEstado() == null ? usuario.getEstado() : request.getEstado());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            usuario.setPassword(passwordEncryptor.encrypt(request.getPassword()));
        }

        usuarioRepo.save(usuario);

        ResponseUsuario response = mapUsuario(usuario);
        response.success();
        response.addMessage("Usuario actualizado correctamente.");
        return response;
    }

    // LOGIN
    public ResponseUsuario login(RequestLogin request) {
        String correo = normalizarCorreo(request.getCorreo());

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(correo, request.getPassword()));
        } catch (AuthenticationException exception) {
            return error("Correo o contraseña incorrectos.");
        }

        Usuario usuario = usuarioRepo.findByCorreoIgnoreCase(correo).orElse(null);
        if (usuario == null || !Boolean.TRUE.equals(usuario.getEstado())) {
            return error("Correo o contraseña incorrectos.");
        }

        ResponseUsuario data = mapUsuario(usuario);
        JwtService.IssuedToken issuedToken = jwtService.issue(
                usuario.getIdUsuario(), usuario.getCorreo(), usuario.getRol());
        data.setToken(issuedToken.value());
        data.setTokenType("Bearer");
        data.setExpiresAt(issuedToken.expiresAt());
        data.success();
        data.addMessage("Inicio de sesión correcto.");
        return data;
    }

    // ELIMINAR
    public void delete(String id) {
        Usuario usuario = usuarioRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));

        if (Boolean.TRUE.equals(usuario.getEstado()) && esRolAdmin(usuario.getRol())
                && contarAdministradoresActivos() <= 1) {
            throw new IllegalStateException(
                    "Debe permanecer al menos un administrador activo en el sistema.");
        }

        usuarioRepo.delete(usuario);
    }

    private long contarAdministradoresActivos() {
        return usuarioRepo.findAll().stream()
                .filter(usuario -> Boolean.TRUE.equals(usuario.getEstado()))
                .filter(usuario -> esRolAdmin(usuario.getRol()))
                .count();
    }

    private boolean esRolAdmin(String rol) {
        String normalizado = normalizarRol(rol);
        return "ADMIN".equals(normalizado);
    }

    private void validar(RequestUsuario request, boolean esAlta) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos del usuario son obligatorios.");
        }
        if (esVacio(request.getNombre())) {
            throw new IllegalArgumentException("El nombre es obligatorio.");
        }
        if (esVacio(request.getApellido())) {
            throw new IllegalArgumentException("El apellido es obligatorio.");
        }
        if (esVacio(request.getCorreo()) || !CORREO_VALIDO.matcher(request.getCorreo().trim()).matches()) {
            throw new IllegalArgumentException("Ingresa un correo electrónico válido.");
        }
        if (request.getNombre().trim().length() > 100 || request.getApellido().trim().length() > 100) {
            throw new IllegalArgumentException("El nombre y el apellido no deben superar los 100 caracteres.");
        }
        if (request.getCorreo().trim().length() > 150) {
            throw new IllegalArgumentException("El correo no debe superar los 150 caracteres.");
        }
        if (!ROLES_VALIDOS.contains(normalizarRol(request.getRol()))) {
            throw new IllegalArgumentException("El rol debe ser ADMIN, CAJERO o COCINA.");
        }
        if (esAlta || (request.getPassword() != null && !request.getPassword().isBlank())) {
            if (request.getPassword() == null || request.getPassword().length() < PASSWORD_MINIMA) {
                throw new IllegalArgumentException(
                        "La contraseña debe tener al menos " + PASSWORD_MINIMA + " caracteres.");
            }
        }
    }

    private boolean esVacio(String valor) {
        return valor == null || valor.isBlank();
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizarRol(String rol) {
        if (rol == null) {
            return "";
        }
        String normalizado = rol.trim().toUpperCase(Locale.ROOT).replace("ADMINISTRADOR", "ADMIN");
        return normalizado.startsWith("ROLE_")
                ? normalizado.substring("ROLE_".length())
                : normalizado;
    }

    private ResponseUsuario error(String mensaje) {
        ResponseUsuario response = new ResponseUsuario();
        response.error();
        response.addMessage(mensaje);
        return response;
    }
}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/business/BusinessVenta.java`

``java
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
                : request.getFechaVenta());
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
            venta.setFechaVenta(request.getFechaVenta());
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
````

## `backfocarela/src/main/java/com/epiis/backfocarela/exception/GlobalExceptionHandler.java`

``java
package com.epiis.backfocarela.exception;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Convierte las excepciones no controladas en respuestas JSON homogéneas.
 * El frontend ya entiende el formato { type, listMessage, message, success }.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(ResponseStatusException exception) {
        HttpStatus status = HttpStatus.resolve(exception.getStatusCode().value());
        if (status == null) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }
        String message = exception.getReason() == null
                ? "No se pudo completar la operación."
                : exception.getReason();
        return build(status, message);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException exception) {
        return build(HttpStatus.BAD_REQUEST, mensaje(exception, "Los datos enviados no son válidos."));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(IllegalStateException exception) {
        return build(HttpStatus.CONFLICT, mensaje(exception, "La operación no está permitida en el estado actual."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(NoSuchElementException exception) {
        return build(HttpStatus.NOT_FOUND, mensaje(exception, "El recurso solicitado no existe."));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException exception) {
        List<String> errores = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.toList());
        if (errores.isEmpty()) {
            errores = List.of("Los datos enviados no son válidos.");
        }
        return build(HttpStatus.BAD_REQUEST, errores);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrity(DataIntegrityViolationException exception) {
        return build(HttpStatus.CONFLICT,
                "La operación entra en conflicto con datos existentes. Revisa los valores e inténtalo de nuevo.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadableBody(HttpMessageNotReadableException exception) {
        return build(HttpStatus.BAD_REQUEST, "El cuerpo de la solicitud no es válido o está mal formado.");
    }

    @ExceptionHandler({ MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class })
    public ResponseEntity<Map<String, Object>> handleBadParameter(Exception exception) {
        return build(HttpStatus.BAD_REQUEST, "Falta un parámetro obligatorio o su formato no es válido.");
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, Object>> handleRuntime(RuntimeException exception) {
        return build(HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error inesperado. Inténtalo de nuevo o contacta al administrador.");
    }

    private String mensaje(Exception exception, String porDefecto) {
        String mensaje = exception.getMessage();
        return mensaje == null || mensaje.isBlank() ? porDefecto : mensaje;
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, String message) {
        return build(status, List.of(message));
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, List<String> messages) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "error");
        body.put("listMessage", messages);
        body.put("message", messages.isEmpty() ? "Ocurrió un error." : messages.get(0));
        body.put("success", false);
        return ResponseEntity.status(status).body(body);
    }
}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/repository/UsuarioRepo.java`

``java
package com.epiis.backfocarela.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Usuario;

public interface UsuarioRepo extends JpaRepository<Usuario, String>{

    List<Usuario> findAll();
    List<Usuario> findByNombre(String nombre);

    List<Usuario> findByNombreContainingIgnoreCase(String nombre);

    Optional<Usuario> findByCorreo(String correo);

    Optional<Usuario> findByCorreoIgnoreCase(String correo);

    boolean existsByCorreo(String correo);

    boolean existsByCorreoIgnoreCase(String correo);

}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/security/CustomUserDetailsService.java`

``java
package com.epiis.backfocarela.security;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.epiis.backfocarela.repository.UsuarioRepo;

@Service
public class CustomUserDetailsService implements UserDetailsService {
    private final UsuarioRepo usuarioRepo;

    public CustomUserDetailsService(UsuarioRepo usuarioRepo) {
        this.usuarioRepo = usuarioRepo;
    }

    @Override
    public UserDetails loadUserByUsername(String correo) throws UsernameNotFoundException {
        return usuarioRepo.findByCorreoIgnoreCase(correo)
                .map(CustomUserDetails::new)
                .orElseThrow(() -> new UsernameNotFoundException("Credenciales incorrectas."));
    }
}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/security/JwtAuthenticationFilter.java`

``java
package com.epiis.backfocarela.security;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.UsuarioRepo;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UsuarioRepo usuarioRepo;

    public JwtAuthenticationFilter(JwtService jwtService, UsuarioRepo usuarioRepo) {
        this.jwtService = jwtService;
        this.usuarioRepo = usuarioRepo;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            String userId = jwtService.validateAndGetUserId(authorization.substring(7).trim());
            Usuario usuario = usuarioRepo.findById(userId).orElse(null);
            if (usuario == null || !Boolean.TRUE.equals(usuario.getEstado())) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Usuario inexistente o inactivo.");
                return;
            }

            CustomUserDetails userDetails = new CustomUserDetails(usuario);
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JwtValidationException exception) {
            SecurityContextHolder.clearContext();
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, exception.getMessage());
            return;
        }

        filterChain.doFilter(request, response);
    }
}
````

## `backfocarela/src/main/java/com/epiis/backfocarela/security/SecurityConfig.java`

``java
package com.epiis.backfocarela.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {
    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> {
                })
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs/**", "/openapi.yaml")
                        .permitAll()
                        // Solo el inicio de sesión es público. El alta de usuarios
                        // requiere un ADMIN autenticado para impedir la autoasignación
                        // pública de roles (ver REQUERIMIENTOS_IMPLEMENTACION.txt).
                        .requestMatchers(HttpMethod.POST, "/usuario/login").permitAll()
                        // El catálogo es público para que los clientes puedan explorar antes de iniciar sesión.
                        // Las operaciones de escritura de producto y categoría siguen protegidas abajo.
                        .requestMatchers(HttpMethod.GET, "/producto/**", "/categoria/listar").permitAll()
                        .requestMatchers("/usuario/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/venta/eliminar/**").hasRole("ADMIN")
                        .requestMatchers("/venta/**", "/comprobante/**")
                        .hasAnyRole("ADMIN", "CAJERO")
                        .requestMatchers("/caja/**").hasAnyRole("ADMIN", "CAJERO")
                        .requestMatchers("/gasto/**", "/categoria-gasto/**", "/inventario/**")
                        .hasRole("ADMIN")
                        .requestMatchers("/pedido/**", "/producto/**",
                                "/categoria/**", "/cliente/**", "/detalle-venta/**")
                        .hasAnyRole("ADMIN", "CAJERO", "COCINA")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
````

## `backfocarela/src/main/resources/application.properties`

``properties
spring.application.name=backfocarela

# Server configuration
server.port=8080
# base de datos (los valores por defecto permiten el entorno local de desarrollo)
spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/focarela}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:123}
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
# JPA configuration
spring.jpa.hibernate.ddl-auto=none
spring.jpa.show-sql=${JPA_SHOW_SQL:false}
spring.jpa.generate-ddl=false
spring.jpa.properties.hibernate.hbm2ddl.auto=none
spring.jpa.hibernate.naming.physical-strategy=org.hibernate.boot.model.naming.PhysicalNamingStrategyStandardImpl

# Secreto JWT. En cualquier entorno compartido o de produccion define
# FOCARELA_JWT_SECRET con un valor aleatorio de al menos 32 bytes y rota el
# valor de desarrollo. Nunca reutilices este valor fuera de localhost.
security.jwt.secret=${FOCARELA_JWT_SECRET:lDySbG3+aJS7SNHQMOdSV9sfZRYdPxlVeVlBb63PZWI=}
security.jwt.expiration-ms=${FOCARELA_JWT_EXPIRATION_MS:900000}
security.cors.allowed-origins=${FOCARELA_ALLOWED_ORIGINS:http://localhost:3000,http://localhost:5173}

# Swagger UI loads the maintained OpenAPI specification from static resources.
springdoc.swagger-ui.url=/openapi.yaml
springdoc.swagger-ui.disable-swagger-default-url=true
````

## `data-base.sql`

``sql
-- ============================================================
-- Esquema de base de datos Focarela
-- Motor: MySQL 8+
-- Uso: crear la base desde cero con este script antes de iniciar
--      el backend (spring.jpa.hibernate.ddl-auto = none).
-- ============================================================

CREATE DATABASE IF NOT EXISTS focarela
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE focarela;

-- ===========================
-- TABLA USUARIO
-- ===========================

CREATE TABLE Usuario (
    idUsuario CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(50) NOT NULL,
    estado BOOLEAN DEFAULT TRUE,
    fecha_creacion DATE DEFAULT (CURRENT_DATE)
);

-- ===========================
-- TABLA CLIENTE
-- ===========================

CREATE TABLE Cliente (
    idCliente CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    correo VARCHAR(150),
    direccion VARCHAR(200),
    INDEX idx_cliente_telefono (telefono)
);

-- ===========================
-- CATEGORIA PRODUCTO
-- ===========================

CREATE TABLE CategoriaProducto (
    idCategoria CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT
);

-- ===========================
-- PRODUCTO
-- ===========================

CREATE TABLE Producto (
    idProducto CHAR(36) PRIMARY KEY,
    idCategoria CHAR(36) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    -- La imagen se guarda como URL o base64; el modelo la declara LONGTEXT.
    imagen LONGTEXT,
    estado BOOLEAN DEFAULT TRUE,

    INDEX idx_producto_categoria_estado (idCategoria, estado),

    CONSTRAINT fk_producto_categoria
        FOREIGN KEY (idCategoria)
        REFERENCES CategoriaProducto(idCategoria)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- INVENTARIO
-- ===========================

CREATE TABLE Inventario (
    idInventario CHAR(36) PRIMARY KEY,
    nombre_insumo VARCHAR(100) NOT NULL,
    cantidad DECIMAL(10,2) NOT NULL,
    unidad_medida VARCHAR(50) NOT NULL,
    stock_minimo DECIMAL(10,2) NOT NULL DEFAULT 0
);

-- ===========================
-- MOVIMIENTO INVENTARIO
-- ===========================

CREATE TABLE MovimientoInventario (
    idMovimiento CHAR(36) PRIMARY KEY,
    idInventario CHAR(36) NOT NULL,
    tipo_movimiento ENUM('ENTRADA','SALIDA') NOT NULL,
    cantidad INT NOT NULL,
    fecha DATE NOT NULL DEFAULT (CURRENT_DATE),
    observacion TEXT,

    INDEX idx_movimiento_inventario_fecha (idInventario, fecha),

    CONSTRAINT fk_movimiento_inventario
        FOREIGN KEY (idInventario)
        REFERENCES Inventario(idInventario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- PEDIDO
-- ===========================

CREATE TABLE Pedido (
    idPedido CHAR(36) PRIMARY KEY,
    idCliente CHAR(36) NOT NULL,
    idUsuario CHAR(36) NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(30) NOT NULL,
    tipoEntrega VARCHAR(30),
    metodoPago VARCHAR(50),
    referencia VARCHAR(200),
    numOrden INT,

    INDEX idx_pedido_fecha_estado (fecha, estado),
    INDEX idx_pedido_cliente (idCliente),
    INDEX idx_pedido_usuario (idUsuario),

    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (idCliente)
        REFERENCES Cliente(idCliente)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CORRELATIVO DIARIO DE PEDIDOS
-- Necesario para generar numOrden por día.
-- ===========================

CREATE TABLE correlativo_pedido_diario (
    fecha DATE PRIMARY KEY,
    ultimoNumero INT NOT NULL DEFAULT 0
);

-- ===========================
-- DETALLE PEDIDO
-- ===========================

CREATE TABLE DetallePedido (
    idDetalle CHAR(36) PRIMARY KEY,
    idPedido CHAR(36) NOT NULL,
    idProducto CHAR(36) NOT NULL,
    cantidad INT NOT NULL,
    -- Copia del precio del producto al momento del pedido. Evita que cambios
    -- posteriores de precio alteren pedidos ya registrados.
    precioUnitario DECIMAL(10,2) NOT NULL,

    INDEX idx_detallepedido_pedido (idPedido),

    CONSTRAINT fk_detallepedido_pedido
        FOREIGN KEY (idPedido)
        REFERENCES Pedido(idPedido)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_detallepedido_producto
        FOREIGN KEY (idProducto)
        REFERENCES Producto(idProducto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- VENTA
-- ===========================

CREATE TABLE Venta (
    idVenta CHAR(36) PRIMARY KEY,
    idPedido CHAR(36) NOT NULL,
    fechaVenta DATE NOT NULL DEFAULT (CURRENT_DATE),
    total DECIMAL(10,2) NOT NULL,
    metodoPago VARCHAR(50) NOT NULL,
    estadoPago VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',

    INDEX idx_venta_fecha_estado (fechaVenta, estadoPago),
    INDEX idx_venta_pedido (idPedido),

    CONSTRAINT fk_venta_pedido
        FOREIGN KEY (idPedido)
        REFERENCES Pedido(idPedido)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- DETALLE VENTA
-- El nombre debe coincidir con @Table(name = "detalleVenta").
-- ===========================

CREATE TABLE detalleVenta (
    idDetalleVenta CHAR(36) PRIMARY KEY,
    idVenta CHAR(36) NOT NULL,
    idProducto CHAR(36) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

    INDEX idx_detalleventa_venta (idVenta),

    CONSTRAINT fk_detalleventa_venta
        FOREIGN KEY (idVenta)
        REFERENCES Venta(idVenta)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_detalleventa_producto
        FOREIGN KEY (idProducto)
        REFERENCES Producto(idProducto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CATEGORIA GASTO
-- ===========================

CREATE TABLE CategoriaGasto (
    idCategoriaGasto CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT
);

-- ===========================
-- GASTO
-- ===========================

CREATE TABLE Gasto (
    idGasto CHAR(36) PRIMARY KEY,
    idCategoriaGasto CHAR(36) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    fecha DATE NOT NULL,
    descripcion TEXT,

    INDEX idx_gasto_fecha (fecha),

    CONSTRAINT fk_gasto_categoria
        FOREIGN KEY (idCategoriaGasto)
        REFERENCES CategoriaGasto(idCategoriaGasto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CAJA
-- ===========================

CREATE TABLE Caja (
    idCaja CHAR(36) PRIMARY KEY,
    idUsuario CHAR(36) NOT NULL,
    fecha DATE NOT NULL,
    totalIngresos DECIMAL(10,2) DEFAULT 0,
    totalEgresos DECIMAL(10,2) DEFAULT 0,
    saldoFinal DECIMAL(10,2) DEFAULT 0,
    estado BOOLEAN DEFAULT TRUE,

    INDEX idx_caja_fecha (fecha),

    CONSTRAINT fk_caja_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- COMPROBANTE DE PAGO
-- ===========================

CREATE TABLE comprobante_pago (
    idComprobante CHAR(36) PRIMARY KEY,
    numeroComprobante VARCHAR(60) NOT NULL UNIQUE,
    tipoComprobante VARCHAR(20) NOT NULL,
    idVenta CHAR(36) NOT NULL UNIQUE,
    nombreCliente VARCHAR(150) NOT NULL,
    tipoDocumento VARCHAR(20) NOT NULL,
    numeroDocumento VARCHAR(20) NOT NULL,
    fechaEmision DATETIME NOT NULL,

    CONSTRAINT fk_comprobante_venta
        FOREIGN KEY (idVenta)
        REFERENCES Venta(idVenta)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- ============================================================
-- MIGRACION PARA BASES EXISTENTES
-- Ejecutar solo si la base ya tenía el esquema anterior.
-- ============================================================
-- ALTER TABLE Pedido
--     ADD COLUMN tipoEntrega VARCHAR(30) NULL,
--     ADD COLUMN metodoPago VARCHAR(50) NULL,
--     ADD COLUMN referencia VARCHAR(200) NULL,
--     ADD COLUMN numOrden INT NULL;
--
-- ALTER TABLE DetallePedido
--     ADD COLUMN precioUnitario DECIMAL(10,2) NOT NULL DEFAULT 0;
--
-- ALTER TABLE Usuario
--     MODIFY COLUMN fecha_creacion DATE NULL;
--
-- ALTER TABLE Producto
--     MODIFY COLUMN imagen LONGTEXT NULL;
--
-- CREATE TABLE IF NOT EXISTS correlativo_pedido_diario (
--     fecha DATE PRIMARY KEY,
--     ultimoNumero INT NOT NULL DEFAULT 0
-- );
--
-- RENAME TABLE DetalleVenta TO detalleVenta;

-- ============================================================
-- DATOS INICIALES (opcional)
-- Crea un administrador con la contraseña hasheada por la aplicación
-- o inserta el usuario desde el endpoint protegido con un ADMIN existente.
-- No se incluyen contraseñas en texto plano en este archivo.
-- ============================================================
````

## `front-jose/public/index.html`

``html
<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#a9361d" />
    <meta
      name="description"
      content="Focarela Pizzería en Abancay: pizzas artesanales, delivery y recojo en tienda. Panel de gestión para el personal."
    />
    <meta name="color-scheme" content="light" />

    <link rel="icon" type="image/png" href="%PUBLIC_URL%/logo-focarela.png" />
    <link rel="apple-touch-icon" href="%PUBLIC_URL%/logo-focarela.png" />
    <link rel="manifest" href="%PUBLIC_URL%/manifest.json" />

    <title>Focarela | Pizzería en Abancay</title>
  </head>
  <body>
    <noscript>Activa JavaScript para usar el catálogo y el panel de Focarela.</noscript>
    <div id="root"></div>
  </body>
</html>
````

## `front-jose/public/manifest.json`

``json
{
  "short_name": "Focarela",
  "name": "Focarela Pizzería",
  "description": "Catálogo y panel de gestión de Focarela Pizzería en Abancay.",
  "lang": "es-PE",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#faf8f5",
  "theme_color": "#a9361d",
  "icons": [
    {
      "src": "logo-focarela.png",
      "type": "image/png",
      "sizes": "312x367"
    }
  ]
}
````

## `front-jose/README.md`

``markdown
# Focarela Frontend

Panel de operación (React) y catálogo web para el backend Spring Boot de Focarela.

## Desarrollo

1. Inicia MySQL y ejecuta el esquema raíz `../data-base.sql` si la base todavía no existe. Ese archivo crea las tablas, columnas e índices que usan las entidades JPA (incluida `comprobante_pago` y el correlativo diario de pedidos).
2. Configura el backend con `FOCARELA_JWT_SECRET` (secreto aleatorio de al menos 32 bytes), `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y `FOCARELA_ALLOWED_ORIGINS` (lista de orígenes separada por comas; no uses `*`).
3. Asegúrate de que exista un usuario activo con rol `ADMIN` o `ADMINISTRADOR`. El alta y administración de usuarios requieren un administrador autenticado.
4. Copia `.env.example` a `.env.local` y ajusta `REACT_APP_API_URL` si el backend no usa `http://localhost:8080`.
5. Ejecuta `npm install` y `npm start`.

La especificación de endpoints y esquemas está en `../backfocarela/src/main/resources/static/openapi.yaml`. Los servicios de `src/api` usan esa API; `src/api/createResource.js` concentra el CRUD estándar y `src/api/api.js` añade el JWT, serializa parámetros y normaliza errores HTTP.

## Rutas

La aplicación usa enrutamiento por hash para funcionar también cuando el build se sirve como archivo estático:

- `#/` — catálogo público.
- `#/admin/login` — inicio de sesión del personal.
- `#/admin/dashboard`, `#/admin/pedidos`, `#/admin/caja`, etc. — módulos del panel.

`src/config/navigation.js` es la fuente única de roles, menú, rutas y permisos. Para agregar una página se registra allí y en el mapa `PAGINAS` de `src/App.js`.

## Autenticación y permisos

El inicio de sesión usa `POST /usuario/login`. El navegador conserva el JWT en `localStorage` y lo elimina al vencer o recibir un 401; la sesión se sincroniza entre pestañas. El backend aplica la autorización por rol en cada solicitud y la navegación del frontend solo refleja esos mismos permisos.

El catálogo es público: `GET /producto/**` y `GET /categoria/listar` no requieren token. Sin embargo, **registrar un pedido desde la tienda requiere una cuenta autorizada** (`ADMIN`, `CAJERO` o `COCINA`) porque `Pedido.idUsuario` es obligatorio y el alta de clientes está protegida. La tienda muestra este requisito antes del checkout y conserva el carrito en `sessionStorage` para que el personal pueda iniciar sesión y volver.

> Limitación conocida: no existe un rol de cliente ni un endpoint público de pedidos. Habilitar la compra autónoma de clientes requiere un endpoint de invitado, un rol `CLIENTE` y un flujo de cobro en caja. Está documentado como siguiente fase.

## Scripts

- `npm start`: servidor local de desarrollo.
- `npm run build`: compilación de producción.
- `npm test`: pruebas de Create React App.

Los comprobantes internos se consultan y descargan mediante los endpoints `/comprobante`. La integración actual no transmite comprobantes a SUNAT.
````

## `front-jose/src/api/caja/apicaja.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/caja');

export const listarCajas = recurso.listar;
export const buscarCajaPorId = recurso.buscarPorId;

// caja: { idUsuario, fecha, totalIngresos, totalEgresos, saldoFinal, estado }
export const crearCaja = recurso.crear;
export const actualizarCaja = recurso.actualizar;
export const eliminarCaja = recurso.eliminar;
````

## `front-jose/src/api/categoriagasto/apicategoriagasto.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/categoria-gasto');

export const listarCategoriasGasto = recurso.listar;

// categoriaGasto: { nombre, descripcion }
export const crearCategoriaGasto = recurso.crear;
export const actualizarCategoriaGasto = recurso.actualizar;
export const eliminarCategoriaGasto = recurso.eliminar;
````

## `front-jose/src/api/categoriap/apicategoriap.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/categoria');

export const listarCategorias = recurso.listar;

// categoria: { nombre, descripcion }
export const crearCategoria = recurso.crear;
export const actualizarCategoria = recurso.actualizar;
export const eliminarCategoria = recurso.eliminar;
````

## `front-jose/src/api/cliente/apicliente.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/cliente');

export const listarClientes = recurso.listar;
export const buscarClientePorId = recurso.buscarPorId;
export const buscarClientesPorNombre = recurso.buscarPorNombre;

// cliente: { nombre, telefono, correo, direccion }
export const crearCliente = recurso.crear;
export const actualizarCliente = recurso.actualizar;
export const eliminarCliente = recurso.eliminar;
````

## `front-jose/src/api/createResource.js`

``javascript
import api from './api';

/**
 * Genera las operaciones CRUD estándar de los recursos REST del backend.
 * Evita repetir la misma estructura en cada módulo de src/api.
 */
export function createResource(ruta) {
  const base = `/${String(ruta).replace(/^\/+|\/+$/g, '')}`;

  return {
    listar: async () => (await api.get(`${base}/listar`)).data,
    buscarPorId: async id => (await api.get(`${base}/buscar/${encodeURIComponent(id)}`)).data,
    buscarPorNombre: async nombre =>
      (await api.get(`${base}/buscar`, { params: { nombre } })).data,
    crear: async payload => (await api.post(`${base}/insertar`, payload)).data,
    actualizar: async (id, payload) =>
      (await api.put(`${base}/actualizar/${encodeURIComponent(id)}`, payload)).data,
    eliminar: async id => (await api.delete(`${base}/eliminar/${encodeURIComponent(id)}`)).data,
  };
}
````

## `front-jose/src/api/gasto/apigasto.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/gasto');

export const listarGastos = recurso.listar;
export const buscarGastoPorId = recurso.buscarPorId;

// gasto: { idCategoriaGasto, monto, fecha, descripcion }
export const crearGasto = recurso.crear;
export const actualizarGasto = recurso.actualizar;
export const eliminarGasto = recurso.eliminar;
````

## `front-jose/src/api/inventario/apiinventario.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/inventario');

export const listarInventario = recurso.listar;
export const buscarInventarioPorId = recurso.buscarPorId;

// inventario: { nombreInsumo, cantidad, unidadMedida, stockMinimo }
export const crearInventario = recurso.crear;
export const actualizarInventario = recurso.actualizar;
export const eliminarInventario = recurso.eliminar;
````

## `front-jose/src/api/pedido/apipedido.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/pedido');

export const listarPedidos = recurso.listar;
export const buscarPedidoPorId = recurso.buscarPorId;

// pedido: { idCliente, idUsuario, estado, detalles: [{ idProducto, cantidad }] }
export const crearPedido = recurso.crear;
export const actualizarPedido = recurso.actualizar;
export const eliminarPedido = recurso.eliminar;
````

## `front-jose/src/api/producto/apiproducto.js`

``javascript
import { createResource } from '../createResource';
import api from '../api';

const recurso = createResource('/producto');

export const listarProductos = recurso.listar;
export const buscarProductoPorId = recurso.buscarPorId;
export const buscarProductosPorNombre = recurso.buscarPorNombre;

export async function listarProductosPorCategoria(idCategoria) {
  const { data } = await api.get(`/producto/categoria/${encodeURIComponent(idCategoria)}`);
  return data;
}

// producto: { idCategoria, nombre, descripcion, precio, imagen, estado }
export const crearProducto = recurso.crear;
export const actualizarProducto = recurso.actualizar;

// Eliminación lógica: el backend pone estado = false.
export const eliminarProducto = recurso.eliminar;
````

## `front-jose/src/api/usuario/apiusuario.js`

``javascript
import { createResource } from '../createResource';
import api from '../api';

const recurso = createResource('/usuario');

export async function login(correo, password) {
  const { data } = await api.post('/usuario/login', { correo, password });
  return data;
}

export const listarUsuarios = recurso.listar;
export const buscarUsuarioPorId = recurso.buscarPorId;

// usuario: { nombre, apellido, correo, password, rol, estado }
export const crearUsuario = recurso.crear;
export const actualizarUsuario = recurso.actualizar;
export const eliminarUsuario = recurso.eliminar;
````

## `front-jose/src/api/venta/apiventa.js`

``javascript
import { createResource } from '../createResource';

const recurso = createResource('/venta');

export const listarVentas = recurso.listar;
export const buscarVentaPorId = recurso.buscarPorId;

// venta: { idPedido, fechaVenta, total, metodoPago, estadoPago }
export const crearVenta = recurso.crear;
export const actualizarVenta = recurso.actualizar;
export const eliminarVenta = recurso.eliminar;
````

## `front-jose/src/App.js`

``javascript
import React, { useEffect, useMemo, useState } from 'react';

import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Pedidos from './pages/Pedidos/Pedidos';
import Caja from './pages/Caja/Caja';
import Inventario from './pages/Inventario/Inventario';
import Gastos from './pages/Gastos/Gastos';
import WebAdmin from './pages/WebAdmin/WebAdmin';
import Reportes from './pages/Reportes/Reportes';
import Usuarios from './pages/Usuarios/Usuarios';
import Comprobantes from './pages/Comprobantes/Comprobantes';
import MainLayout from './layout/MainLayout';
import Home from './page/home/home';
import { useAuth } from './context/AuthContext';
import {
  ROUTES,
  getPagesForRole,
  normalizeRole,
  pathForPage,
  resolveRoute,
} from './config/navigation';
import { getHashPath, migrateLegacyAdminPath, navegar } from './utils/router';

const PAGINAS = {
  Dashboard,
  Pedidos,
  Caja,
  Inventario,
  Gastos,
  'Web Admin': WebAdmin,
  Reportes,
  Usuarios,
  Comprobantes,
};

function App() {
  const { autenticado, usuario, cerrarSesion } = useAuth();
  const [ruta, setRuta] = useState(getHashPath);
  const [sesionExpirada, setSesionExpirada] = useState(false);

  useEffect(() => {
    const sincronizar = () => setRuta(getHashPath());
    const handleExpired = () => {
      setSesionExpirada(true);
      cerrarSesion();
    };

    window.addEventListener('hashchange', sincronizar);
    window.addEventListener('popstate', sincronizar);
    window.addEventListener('focarela:sesion-expirada', handleExpired);

    // Compatibilidad con enlaces antiguos /admin/...
    migrateLegacyAdminPath();
    sincronizar();

    return () => {
      window.removeEventListener('hashchange', sincronizar);
      window.removeEventListener('popstate', sincronizar);
      window.removeEventListener('focarela:sesion-expirada', handleExpired);
    };
  }, [cerrarSesion]);

  const rol = normalizeRole(usuario?.rol);
  const route = resolveRoute(ruta, rol);
  const paginasPermitidas = useMemo(() => getPagesForRole(rol), [rol]);

  // Normaliza rutas inválidas o reservadas para el rol actual.
  useEffect(() => {
    if (!autenticado) return;
    if (route.type === 'login' || route.type === 'unknown' || route.type === 'forbidden') {
      navegar(pathForPage(paginasPermitidas[0]?.name), { replace: true });
    }
  }, [autenticado, route.type, paginasPermitidas]);

  if (route.type === 'home') return <Home />;

  const cerrarSesionYVolver = () => {
    cerrarSesion();
    setSesionExpirada(false);
    navegar(ROUTES.LOGIN, { replace: true });
  };

  if (!autenticado) {
    return (
      <Login
        aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
        onLogin={() => setSesionExpirada(false)}
      />
    );
  }

  if (paginasPermitidas.length === 0) {
    return (
      <main style={{ maxWidth: 560, margin: '80px auto', padding: 24 }}>
        <h1>Acceso no habilitado</h1>
        <p role="alert">
          Tu cuenta no tiene un rol habilitado para usar el panel. Contacta al administrador.
        </p>
        <button type="button" onClick={cerrarSesionYVolver}>
          Volver al inicio de sesión
        </button>
      </main>
    );
  }

  const paginaActual = route.type === 'page' ? route.page : paginasPermitidas[0].name;
  const Contenido = PAGINAS[paginaActual] || Dashboard;

  return (
    <MainLayout
      pagina={paginaActual}
      rol={rol}
      usuario={usuario}
      onCerrarSesion={cerrarSesionYVolver}
      onCambiarPagina={nombre => {
        if (paginasPermitidas.some(pagina => pagina.name === nombre)) {
          navegar(pathForPage(nombre));
        }
      }}
      aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
    >
      <Contenido />
    </MainLayout>
  );
}

export default App;
````

## `front-jose/src/components/Sidebar.css`

``css
.sidebar {
  width: 240px;
  min-height: 100vh;
  background: #1a1a2e;
  display: flex;
  flex-direction: column;
  padding: 24px 0;
  box-sizing: border-box;
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 24px 28px;
}

.sidebar-logo-icon {
  background: #e67e22;
  border-radius: 10px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.sidebar-logo-text {
  color: white;
  font-weight: bold;
  font-size: 18px;
  letter-spacing: 0.5px;
}

.sidebar-menu {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.sidebar-item {
  color: #a0a0b8;
  width: calc(100% - 12px);
  border: 0;
  border-left: 3px solid transparent;
  background: transparent;
  font-family: inherit;
  text-align: left;
  padding: 14px 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  border-left: 3px solid transparent;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.05);
}

.sidebar-item.activo {
  color: #e67e22;
  background: rgba(230, 126, 34, 0.1);
  border-left: 3px solid #e67e22;
}

.sidebar-icon {
  font-size: 16px;
}

.sidebar-store-link {
  margin: 4px 16px 0;
  padding: 9px 12px;
  border-radius: 8px;
  color: #d7d5e0;
  font-size: 12px;
  font-weight: 650;
  text-decoration: none;
}

.sidebar-store-link:hover {
  color: #fff;
  background: rgba(255, 255, 255, .08);
}

.sidebar-footer {
  color: #6a6a80;
  font-size: 12px;
  padding: 16px 24px 0;
}

.sidebar-logo-img {
  width: 65px;
  height: 65px;
  border-radius: 10px;
  object-fit: cover;
}

.sidebar-account { margin: 12px 16px 0; padding: 12px; border: 1px solid rgba(255,255,255,.12); border-radius: 10px; display: flex; flex-direction: column; gap: 4px; }
.sidebar-account-name { color: #fff; font-size: 13px; font-weight: 650; overflow-wrap: anywhere; }
.sidebar-account-role { color: #b8b6c9; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; }
.sidebar-logout { margin: 8px 16px 0; border: 0; background: transparent; color: #d7d5e0; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px; text-align: left; }
.sidebar-logout:hover { color: white; background: rgba(255,255,255,.08); }
````

## `front-jose/src/components/Sidebar.js`

``javascript
import React from 'react';

import './Sidebar.css';

import logoFocarela from '../assets/logo_focarela.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome,
  faCoffee,
  faBox,
  faChartLine,
  faUser,
  faReceipt,
  faSignOutAlt,
} from '@fortawesome/free-solid-svg-icons';

import { getPagesForRole, getRoleName } from '../config/navigation';

const ICONS = {
  home: faHome,
  coffee: faCoffee,
  box: faBox,
  chart: faChartLine,
  user: faUser,
  receipt: faReceipt,
};

function Sidebar({ activo, onCambiarPagina, rol = 'ADMIN', usuario, onCerrarSesion }) {
  const paginas = getPagesForRole(rol);

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <img src={logoFocarela} alt="Focarela" className="sidebar-logo-img" />
        <span className="sidebar-logo-text">FOCARELA</span>
      </div>

      <nav className="sidebar-menu" aria-label="Navegación principal">
        {paginas.map(pagina => (
          <button
            type="button"
            key={pagina.name}
            className={`sidebar-item ${activo === pagina.name ? 'activo' : ''}`}
            onClick={() => onCambiarPagina(pagina.name)}
            aria-current={activo === pagina.name ? 'page' : undefined}
            aria-label={pagina.label}
            title={pagina.label}
          >
            <span className="sidebar-icon">
              <FontAwesomeIcon icon={ICONS[pagina.icon] || faBox} />
            </span>
            {pagina.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-account">
        <span className="sidebar-account-name">
          {usuario?.nombreCompleto || usuario?.nombre || 'Usuario'}
        </span>
        <span className="sidebar-account-role">{getRoleName(rol)}</span>
      </div>

      <button type="button" className="sidebar-logout" onClick={onCerrarSesion}>
        <FontAwesomeIcon icon={faSignOutAlt} /> Cerrar sesión
      </button>
      <a className="sidebar-store-link" href="#/">
        Ver tienda
      </a>
      <div className="sidebar-footer">Focarela · Abancay, Perú</div>
    </div>
  );
}

export default Sidebar;
````

## `front-jose/src/components/Topbar.js`

``javascript
import React from 'react';

import './Topbar.css';

import { useAuth } from '../context/AuthContext';
import { getRoleName, normalizeRole } from '../config/navigation';

// OBTENER NOMBRE COMPLETO

function obtenerNombre(usuario) {
  const nombre = String(
    usuario?.nombre ?? ''
  ).trim();

  const apellido = String(
    usuario?.apellido ?? ''
  ).trim();

  return [nombre, apellido]
    .filter(Boolean)
    .join(' ');
}

// GENERAR INICIALES DEL USUARIO

function obtenerIniciales(usuario) {
  const nombre = String(
    usuario?.nombre ?? ''
  ).trim();

  const apellido = String(
    usuario?.apellido ?? ''
  ).trim();

  if (nombre && apellido) {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`
      .toUpperCase();
  }

  const nombreCompleto = nombre || apellido;

  if (nombreCompleto) {
    const palabras = nombreCompleto
      .split(/\s+/)
      .filter(Boolean);

    return palabras
      .slice(0, 2)
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase();
  }

  if (usuario?.correo) {
    return String(usuario.correo)
      .trim()
      .slice(0, 2)
      .toUpperCase() || 'U';
  }

  return 'U';
}

// COMPONENTE PRINCIPAL

function Topbar({ titulo }) {
  const { usuario } = useAuth();

  const nombreCompleto =
    obtenerNombre(usuario) ||
    usuario?.correo ||
    'Usuario';

  const rol = normalizeRole(usuario?.rol);

  const nombreRol = usuario ? getRoleName(rol) : 'Sesión no disponible';

  const iniciales = obtenerIniciales(usuario);

  const tituloPagina =
    String(titulo ?? '').trim() ||
    'Panel de gestión';

  const claseRol = {
    ADMIN: 'administrador',
    CAJERO: 'cajero',
    COCINA: 'cocina'
  }[rol] || 'desconocido';

  return (
    <header
      className="topbar-global"
      aria-label="Encabezado del sistema"
    >

      {/* IDENTIFICACIÓN DEL MÓDULO */}

      <div className="topbar-contexto">

        <span className="topbar-eyebrow">
          FOCARELA · PANEL DE GESTIÓN
        </span>

        <span
          className="topbar-titulo"
          title={tituloPagina}
        >
          {tituloPagina}
        </span>

      </div>

      {/* INFORMACIÓN DEL USUARIO */}

      <div
        className="topbar-user"
        aria-label="Información de la cuenta actual"
      >

        <div className="topbar-user-info">

          <span
            className="topbar-user-name"
            title={nombreCompleto}
          >
            {nombreCompleto}
          </span>

          <span
            className={`topbar-user-role ${claseRol}`}
          >

            <span
              className="topbar-role-dot"
              aria-hidden="true"
            />

            {nombreRol}

          </span>

        </div>

        {/* AVATAR AUTOMÁTICO */}

        <div
          className="topbar-avatar"
          aria-hidden="true"
          title={nombreCompleto}
        >
          {iniciales}
        </div>

      </div>

    </header>
  );
}

export default Topbar;
````

## `front-jose/src/config/navigation.js`

``javascript
/**
 * Fuente única de verdad para roles, páginas y rutas del panel.
 * Sidebar, App y cualquier guard de acceso deben usar este archivo.
 */

export const ROLE_NAMES = {
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
  COCINA: 'Personal de cocina',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/admin/login',
  ADMIN: '/admin',
};

// El orden de este objeto define el orden del menú lateral.
export const PAGES = {
  Dashboard: {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: 'home',
    roles: ['ADMIN', 'CAJERO', 'COCINA'],
  },
  Pedidos: {
    label: 'Pedidos',
    path: '/admin/pedidos',
    icon: 'coffee',
    roles: ['ADMIN', 'CAJERO', 'COCINA'],
  },
  Caja: {
    label: 'Caja',
    path: '/admin/caja',
    icon: 'box',
    roles: ['ADMIN', 'CAJERO'],
  },
  Inventario: {
    label: 'Inventario',
    path: '/admin/inventario',
    icon: 'chart',
    roles: ['ADMIN'],
  },
  Gastos: {
    label: 'Gastos',
    path: '/admin/gastos',
    icon: 'user',
    roles: ['ADMIN'],
  },
  'Web Admin': {
    label: 'Web Admin',
    path: '/admin/web',
    icon: 'box',
    roles: ['ADMIN'],
  },
  Reportes: {
    label: 'Reportes',
    path: '/admin/reportes',
    icon: 'chart',
    roles: ['ADMIN'],
  },
  Comprobantes: {
    label: 'Comprobantes',
    path: '/admin/comprobantes',
    icon: 'receipt',
    roles: ['ADMIN', 'CAJERO'],
  },
  Usuarios: {
    label: 'Usuarios',
    path: '/admin/usuarios',
    icon: 'user',
    roles: ['ADMIN'],
  },
};

export const PAGE_BY_PATH = Object.fromEntries(
  Object.entries(PAGES).map(([name, page]) => [page.path, name])
);

export function normalizeRole(role) {
  return String(role ?? '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '')
    .replace('ADMINISTRADOR', 'ADMIN');
}

export function getRoleName(role) {
  return ROLE_NAMES[normalizeRole(role)] || 'Sin rol';
}

export function getPagesForRole(role) {
  const normalized = normalizeRole(role);
  return Object.entries(PAGES)
    .filter(([, page]) => page.roles.includes(normalized))
    .map(([name, page]) => ({ name, ...page }));
}

export function canAccessPage(pageName, role) {
  const page = PAGES[pageName];
  return Boolean(page && page.roles.includes(normalizeRole(role)));
}

export function pathForPage(pageName) {
  return PAGES[pageName]?.path || ROUTES.ADMIN;
}

/**
 * Traduce una ruta hash a un tipo de pantalla.
 * type: home | login | page | forbidden | unknown
 */
export function resolveRoute(path, role) {
  const clean = String(path || ROUTES.HOME).split('?')[0];
  const normalized = clean.length > 1 ? clean.replace(/\/+$/, '') : clean;

  if (normalized === ROUTES.HOME) return { type: 'home' };
  if (normalized === ROUTES.LOGIN) return { type: 'login' };

  if (normalized === ROUTES.ADMIN) {
    const first = getPagesForRole(role)[0];
    return { type: 'page', page: first?.name || 'Dashboard' };
  }

  const pageName = PAGE_BY_PATH[normalized];
  if (!pageName) return { type: 'unknown' };
  if (!canAccessPage(pageName, role)) return { type: 'forbidden', page: pageName };
  return { type: 'page', page: pageName };
}
````

## `front-jose/src/config/navigation.test.js`

``javascript
import {
  ROUTES,
  getPagesForRole,
  normalizeRole,
  pathForPage,
  resolveRoute,
} from './navigation';
import { validateCheckout } from '../utils/validation';

describe('navegación por rol', () => {
  test('normaliza el rol heredado ADMINISTRADOR a ADMIN', () => {
    expect(normalizeRole('ADMINISTRADOR')).toBe('ADMIN');
    expect(normalizeRole('ROLE_CAJERO')).toBe('CAJERO');
    expect(normalizeRole(null)).toBe('');
  });

  test('cocina solo accede a Dashboard y Pedidos', () => {
    expect(getPagesForRole('COCINA').map(pagina => pagina.name)).toEqual([
      'Dashboard',
      'Pedidos',
    ]);
  });

  test('cajero accede a Caja, Pedidos y Comprobantes, no a Usuarios', () => {
    const paginas = getPagesForRole('CAJERO').map(pagina => pagina.name);
    expect(paginas).toEqual(expect.arrayContaining(['Dashboard', 'Pedidos', 'Caja', 'Comprobantes']));
    expect(paginas).not.toContain('Usuarios');
  });

  test('resuelve rutas conocidas y rechaza las prohibidas', () => {
    expect(resolveRoute(ROUTES.HOME, 'ADMIN')).toEqual({ type: 'home' });
    expect(resolveRoute(ROUTES.LOGIN, 'ADMIN')).toEqual({ type: 'login' });
    expect(resolveRoute('/admin', 'COCINA')).toEqual({ type: 'page', page: 'Dashboard' });
    expect(resolveRoute('/admin/caja/', 'CAJERO')).toEqual({ type: 'page', page: 'Caja' });
    expect(resolveRoute('/admin/caja', 'COCINA')).toEqual({ type: 'forbidden', page: 'Caja' });
    expect(resolveRoute('/ruta-inexistente', 'ADMIN')).toEqual({ type: 'unknown' });
  });

  test('cada página tiene una ruta única', () => {
    const rutas = ['Dashboard', 'Pedidos', 'Caja', 'Inventario', 'Gastos', 'Web Admin', 'Reportes', 'Comprobantes', 'Usuarios'].map(pathForPage);
    expect(new Set(rutas).size).toBe(rutas.length);
    rutas.forEach(ruta => expect(ruta.startsWith('/admin/')).toBe(true));
  });
});

describe('validación del checkout', () => {
  const base = {
    nombre: 'Ana Pérez',
    telefono: '987654321',
    correo: '',
    direccion: 'Av. Principal 123',
    tipoEntrega: 'Delivery',
  };

  test('acepta datos completos de delivery', () => {
    expect(validateCheckout(base)).toEqual({});
  });

  test('exige dirección solo para delivery', () => {
    expect(validateCheckout({ ...base, direccion: '' }).direccion).toBeDefined();
    expect(validateCheckout({ ...base, direccion: '', tipoEntrega: 'Para llevar' }).direccion).toBeUndefined();
  });

  test('rechaza teléfonos que no son celulares de 9 dígitos', () => {
    expect(validateCheckout({ ...base, telefono: '123' }).telefono).toBeDefined();
    expect(validateCheckout({ ...base, telefono: '887654321' }).telefono).toBeDefined();
  });

  test('valida el correo solo cuando se informa', () => {
    expect(validateCheckout({ ...base, correo: '' }).correo).toBeUndefined();
    expect(validateCheckout({ ...base, correo: 'no-es-correo' }).correo).toBeDefined();
  });
});
````

## `front-jose/src/hooks/useDialogA11y.ts`

``typescript
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Comportamiento común de diálogos: foco inicial, trampa de foco, cierre con
 * Escape, bloqueo del scroll de fondo y restauración del foco al cerrar.
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>(
  abierto: boolean,
  cerrar: () => void
) {
  const ref = useRef<T>(null);
  const cerrarRef = useRef(cerrar);

  cerrarRef.current = cerrar;

  useEffect(() => {
    if (!abierto) return undefined;

    const anterior = document.activeElement as HTMLElement | null;
    const nodo = ref.current;
    if (!nodo) return undefined;

    const obtenerEnfocables = () =>
      Array.from(nodo.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        elemento => !elemento.hasAttribute("hidden") && elemento.offsetParent !== null
      );

    const primero = obtenerEnfocables()[0];
    (primero || nodo).focus();

    const onKeyDown = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        cerrarRef.current();
        return;
      }

      if (evento.key !== "Tab") return;

      const enfocables = obtenerEnfocables();
      if (enfocables.length === 0) {
        evento.preventDefault();
        return;
      }

      const primerElemento = enfocables[0];
      const ultimoElemento = enfocables[enfocables.length - 1];
      const activo = document.activeElement;

      if (evento.shiftKey && (activo === primerElemento || activo === nodo)) {
        evento.preventDefault();
        ultimoElemento.focus();
      } else if (!evento.shiftKey && activo === ultimoElemento) {
        evento.preventDefault();
        primerElemento.focus();
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflowAnterior;
      anterior?.focus?.();
    };
  }, [abierto]);

  return ref;
}
````

## `front-jose/src/index.css`

``css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

code {
  font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New',
    monospace;
}

body { background: #f6f4f1; color: #292522; }
button, input, select, textarea { font: inherit; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .6; }
:focus-visible { outline: 3px solid rgba(201, 71, 34, .4); outline-offset: 2px; }
.app-notice { padding: 10px 24px; color: #83500f; background: #fff2d6; border-bottom: 1px solid #f2ddb4; }
.page-heading { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin: 0 0 24px; }
.page-heading h1 { margin: 0; font-size: clamp(24px, 3vw, 34px); color: #292522; }
.page-heading p { margin: 7px 0 0; color: #77716c; }
.eyebrow { color: #b64a20 !important; font-size: 11px; font-weight: 800; letter-spacing: .12em; }
.page-heading button, .form-actions button, .user-form button[type="submit"] { border: 0; border-radius: 9px; padding: 10px 16px; background: #c94722; color: #fff; font-weight: 650; }
.card, .usuarios-card { background: #fff; border: 1px solid #ece8e2; border-radius: 14px; box-shadow: 0 5px 20px rgba(41, 37, 34, .04); }
.table-scroll { width: 100%; overflow-x: auto; }
.usuarios-table, .pedidos-table { width: 100%; border-collapse: collapse; }
.usuarios-table th, .usuarios-table td, .pedidos-table th, .pedidos-table td { padding: 13px 15px; border-bottom: 1px solid #efede9; text-align: left; }
.usuarios-table th, .pedidos-table th { color: #77716c; font-size: 11px; letter-spacing: .06em; }
.form-alert { margin: 14px 0; }
.form-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.form-actions button:first-child { color: #49433e; background: #f1efec; }
.modal-overlay { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 20px; background: rgba(30, 25, 21, .48); }
.modal-card { width: min(100%, 480px); max-height: 90vh; overflow-y: auto; padding: 24px; border-radius: 16px; background: #fff; box-shadow: 0 24px 70px rgba(0, 0, 0, .18); }
.modal-card h2 { margin: 0 0 16px; }
.modal-card label, .user-form > label { display: grid; gap: 6px; margin: 12px 0; font-size: 13px; font-weight: 650; }
.modal-card input, .modal-card select, .modal-card textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #ddd8d2; border-radius: 8px; }
.user-form .user-active { display: flex; align-items: center; }
.user-form .user-active input { width: auto; }
.catalog-error { max-width: 900px; margin: 20px auto; padding: 16px; color: #824320; background: #fff3df; border-radius: 12px; }
.catalog-error a { margin-left: 8px; color: #b43d1c; font-weight: 700; }
.store-notice { padding: 12px 20px; text-align: center; color: #653b08; background: #fff3d8; border-bottom: 1px solid #ead4a5; font-size: 14px; }
.store-notice a { color: #963018; font-weight: 800; }

/* Shared usability and visual language */
:root {
  color-scheme: light;
  --brand: #b83d20;
  --brand-dark: #963018;
  --ink: #292522;
  --muted: #625c56;
  --line: #e6e0d9;
  --surface: #fff;
  --surface-soft: #f8f6f3;
}

html { scroll-behavior: smooth; }
body { color: var(--ink); background: #f7f5f2; line-height: 1.5; }
button, a, input, select, textarea { -webkit-tap-highlight-color: transparent; }
button:not(:disabled):hover { filter: brightness(.97); }
button:active:not(:disabled) { transform: translateY(1px); }
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible,
[role="button"]:focus-visible { outline: 3px solid #d47a5d; outline-offset: 3px; }
input, select, textarea { min-height: 42px; color: var(--ink); }
input::placeholder, textarea::placeholder { color: #716a64; opacity: 1; }
::selection { color: #fff; background: #963018; }

.sidebar { background: #29221f; box-shadow: 4px 0 24px rgba(37, 29, 24, .08); flex-shrink: 0; }
.sidebar-logo { min-height: 70px; }
.sidebar-item { min-height: 46px; color: #e1dcd7; border-radius: 0 10px 10px 0; margin-right: 12px; transition: background .16s ease, color .16s ease; }
.sidebar-item:hover { color: #fff; background: rgba(255,255,255,.1); }
.sidebar-item.activo { color: #fff; background: #71351f; border-left-color: #f1a16d; font-weight: 700; }
.sidebar-account { border-color: rgba(255,255,255,.2); }
.sidebar-logout { min-height: 44px; }
.main-content, .usuarios-page, .reportes-page, .gastos-page, .webadmin-page, .caja-page, .pedidos-page { color: var(--ink); }
.card, .usuarios-card, .caja-card, .caja-stat-card, .menu-card, .carrito-card, .stat-card { border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 5px 20px rgba(41,37,34,.045); }
.page-heading h1, .caja-header h1 { letter-spacing: -.025em; }
.page-heading p, .form-hint, .help-text { color: var(--muted); }
.page-heading button, .form-actions button:not(:first-child), .user-form button[type="submit"], .cierre-btn { background: var(--brand); transition: background .16s ease, box-shadow .16s ease; }
.page-heading button:hover, .form-actions button:not(:first-child):hover, .user-form button[type="submit"]:hover, .cierre-btn:hover { background: var(--brand-dark); box-shadow: 0 4px 12px rgba(150,48,24,.2); }
.usuarios-table th, .pedidos-table th, .movimientos-table th { color: #514b46; background: #f8f6f3; font-weight: 700; }
.usuarios-table tbody tr:hover, .pedidos-table tbody tr:hover, .movimientos-table tbody tr:hover { background: #fff9f5; }
.usuarios-table td, .pedidos-table td, .movimientos-table td { color: #342f2b; }
.modal-overlay, .order-modal-backdrop { backdrop-filter: blur(3px); }
.modal-card, .order-detail-modal, .receipt-modal { border: 1px solid rgba(255,255,255,.7); }
.modal-card label, .user-form > label { color: #39332e; }
.modal-card input:focus, .modal-card select:focus, .modal-card textarea:focus { border-color: #b83d20; box-shadow: 0 0 0 3px rgba(184,61,32,.14); outline: none; }
.app-notice { color: #653b08; background: #fff3d8; border-color: #ead4a5; font-weight: 600; }
.form-alert, [role="alert"] { line-height: 1.45; }
.estado-badge, .estado-pill, .badge, .source-chip { line-height: 1.35; }

/* Storefront */
.bg-gray-100 { background: #faf8f5 !important; }
.bg-white.rounded-3xl { border: 1px solid #eee7df; box-shadow: 0 8px 28px rgba(50,35,25,.08); transition: box-shadow .2s ease, transform .2s ease; }
.bg-white.rounded-3xl:hover { box-shadow: 0 14px 34px rgba(50,35,25,.14); transform: translateY(-3px); }
.bg-white.rounded-3xl img { background: #f2ede7; }
.bg-white.rounded-3xl h2 { color: #292522; }
.bg-white.rounded-3xl button, .bg-red-700 { background-color: #a9361d; }
.bg-white.rounded-3xl button:hover, .hover\\:bg-red-800:hover { background-color: #842b18; }
.catalog-error { border: 1px solid #efd09d; line-height: 1.5; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}

@media (max-width: 760px) {
  .page-heading { align-items: flex-start; flex-direction: column; }
  .main-content, .usuarios-page, .reportes-page, .gastos-page, .webadmin-page, .caja-page, .pedidos-page { padding: 18px !important; }
  .sidebar { width: 190px !important; min-width: 190px; padding: 14px 0 !important; }
  .sidebar-logo { gap: 8px; padding: 0 12px 16px !important; }
  .sidebar-logo-img { width: 44px !important; height: 44px !important; }
  .sidebar-logo-text { font-size: 15px; }
  .sidebar-item { justify-content: flex-start; padding: 12px 12px !important; font-size: 12px !important; gap: 8px; }
  .sidebar-item .sidebar-icon { font-size: 15px; }
  .sidebar-account { margin: 8px 8px 0; padding: 9px; }
  .sidebar-account-name { font-size: 11px; }
  .sidebar-account-role { font-size: 10px; }
  .sidebar-footer { padding: 12px 10px 0; font-size: 10px; }
  .sidebar-logout { justify-content: flex-start; font-size: 11px !important; margin: 8px; padding: 10px !important; }
  .sidebar-logout svg { font-size: 14px; }
  .topbar-global { padding: 13px 16px; }
  .caja-stats, .caja-grid { grid-template-columns: 1fr; }
  .content-grid { grid-template-columns: 1fr; }
  .login-bg { padding: 16px 0; }
  .login-card { width: min(100% - 24px, 480px); }
}

@media (max-width: 480px) {
  .sidebar { width: 58px !important; min-width: 58px; }
  .sidebar-logo { justify-content: center; padding: 0 5px 12px !important; }
  .sidebar-logo-img { width: 40px !important; height: 40px !important; }
  .sidebar-logo-text, .sidebar-account-name, .sidebar-account-role, .sidebar-footer { display: none !important; }
  .sidebar-item { justify-content: center; margin-right: 5px; padding: 12px 4px !important; font-size: 0 !important; }
  .sidebar-item .sidebar-icon { font-size: 17px; }
  .sidebar-account { display: none; }
  .sidebar-logout { justify-content: center; font-size: 0 !important; padding: 12px 4px !important; }
  .sidebar-logout svg { font-size: 16px; }
  .login-card { min-height: 0; }
  .login-left { min-height: 112px; }
  .login-right { padding: 28px 22px; }
  .page-heading button, .refresh-button { width: 100%; }
}
````

## `front-jose/src/index.js`

``javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
````

## `front-jose/src/page/home/components/CartDrawer.tsx`

``tsx
import React from "react";
import CartItem from "./CartItem";
import { ItemCarrito } from "../home";
import { formatCurrency } from "../../../utils/format";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: ItemCarrito[];
  total: number;
  autenticado: boolean;
  cambiarCantidad: (id: string | number, delta: number) => void;
  quitarProducto: (id: string | number) => void;
  vaciarCarrito: () => void;
  irAPagar: () => void;
}

export default function CartDrawer({
  abierto,
  cerrar,
  carrito,
  total,
  autenticado,
  cambiarCantidad,
  quitarProducto,
  vaciarCarrito,
  irAPagar,
}: Props) {
  const dialogoRef = useDialogA11y(abierto, cerrar);

  if (!abierto) return null;

  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-end z-50"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex={-1}
        className="bg-white w-full sm:max-w-[440px] h-full shadow-xl flex flex-col"
      >
        <div className="flex justify-between items-center gap-4 p-5 sm:p-6 border-b">
          <div>
            <h2 id="cart-title" className="text-2xl font-bold">
              Mi pedido
            </h2>
            <p className="text-sm text-gray-500">
              {unidades} {unidades === 1 ? "producto" : "productos"}
            </p>
          </div>

          <button
            type="button"
            onClick={cerrar}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar el carrito"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {carrito.length === 0 ? (
            <div className="text-center mt-16 text-gray-500">
              <div className="text-6xl" aria-hidden="true">
                🛒
              </div>
              <p className="mt-4 font-semibold">Tu carrito está vacío</p>
              <p className="mt-1 text-sm">Agrega productos del menú para comenzar.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {carrito.map(item => (
                  <CartItem
                    key={`${item.id}-${item.tamano}`}
                    item={item}
                    cambiarCantidad={cambiarCantidad}
                    quitarProducto={quitarProducto}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={vaciarCarrito}
                className="mt-4 text-sm font-semibold text-red-700 hover:underline"
              >
                Vaciar carrito
              </button>
            </>
          )}
        </div>

        <div className="border-t p-5 sm:p-6">
          {!autenticado && carrito.length > 0 && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">
              Para registrar el pedido necesitas una cuenta autorizada.{" "}
              <a href="#/admin/login" className="font-bold underline">
                Inicia sesión
              </a>
              ; el carrito se conserva en esta pestaña.
            </div>
          )}

          <div className="flex justify-between text-xl font-bold mb-5">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button
            type="button"
            disabled={carrito.length === 0}
            onClick={irAPagar}
            className={`w-full py-4 rounded-xl font-bold text-white ${
              carrito.length === 0
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-red-700 hover:bg-red-800"
            }`}
          >
            Continuar con el pedido
          </button>

          <p className="mt-3 text-center text-xs text-gray-500">
            El pago se coordina al recoger o recibir el pedido.
          </p>
        </div>
      </div>
    </div>
  );
}
````

## `front-jose/src/page/home/components/CartItem.tsx`

``tsx
import React from "react";
import { ItemCarrito } from "../home";
import { formatCurrency } from "../../../utils/format";

interface Props {
  item: ItemCarrito;
  cambiarCantidad: (id: string | number, delta: number) => void;
  quitarProducto: (id: string | number) => void;
}

export default function CartItem({ item, cambiarCantidad, quitarProducto }: Props) {
  return (
    <article className="flex items-center gap-3 border rounded-xl p-3">
      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
        <img
          src={item.imagen}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-base leading-tight truncate">{item.nombre}</h3>
        <p className="text-gray-500 text-sm">{formatCurrency(item.precio)} c/u</p>

        <div className="flex items-center gap-2 mt-2">
          <button
            type="button"
            onClick={() => cambiarCantidad(item.id, -1)}
            className="w-9 h-9 rounded-lg border border-gray-300 hover:bg-gray-100 text-lg leading-none"
            aria-label={`Quitar una unidad de ${item.nombre}`}
          >
            −
          </button>
          <span className="min-w-6 text-center font-semibold" aria-live="polite">
            {item.cantidad}
          </span>
          <button
            type="button"
            onClick={() => cambiarCantidad(item.id, 1)}
            className="w-9 h-9 rounded-lg border border-gray-300 hover:bg-gray-100 text-lg leading-none"
            aria-label={`Agregar una unidad de ${item.nombre}`}
          >
            +
          </button>

          <button
            type="button"
            onClick={() => quitarProducto(item.id)}
            className="ml-auto text-xs font-semibold text-red-700 hover:underline"
          >
            Quitar
          </button>
        </div>
      </div>

      <div className="text-right font-bold text-red-700 whitespace-nowrap">
        {formatCurrency(item.precio * item.cantidad)}
      </div>
    </article>
  );
}
````

## `front-jose/src/page/home/components/CategoryFilter.tsx`

``tsx
import React from "react";

interface Props {
  categoria: string;
  setCategoria: (categoria: string) => void;
  categorias: Array<{ idCategoria: string; nombre: string }>;
}

export default function CategoryFilter({
  categoria,
  setCategoria,
  categorias: categoriasBackend,
}: Props) {
  const categorias = [{ idCategoria: "todos", nombre: "Todos los productos" }, ...categoriasBackend];

  return (
    <section className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto py-5 px-4">
        <div
          className="flex md:justify-center gap-3 overflow-x-auto pb-1"
          role="group"
          aria-label="Filtrar el menú por categoría"
        >
          {categorias.map(item => {
            const activo = categoria === item.idCategoria;
            return (
              <button
                key={item.idCategoria}
                type="button"
                onClick={() => setCategoria(item.idCategoria)}
                aria-pressed={activo}
                className={`px-5 py-2.5 rounded-full font-semibold duration-200 text-sm md:text-base whitespace-nowrap ${
                  activo
                    ? "bg-yellow-400 text-black shadow-md"
                    : "bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {item.nombre}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
````

## `front-jose/src/page/home/components/CheckoutModal.tsx`

``tsx
import React, { useState } from "react";
import { CheckoutDatos } from "../home";
import { formatCurrency } from "../../../utils/format";
import { validateCheckout } from "../../../utils/validation";
import { getErrorMessage } from "../../../utils/errors";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: any[];
  total: number;
  autenticado: boolean;
  confirmar: (datos: CheckoutDatos) => Promise<void>;
}

const DATOS_INICIALES = {
  nombre: "",
  telefono: "",
  correo: "",
  direccion: "",
  tipoEntrega: "Delivery",
  metodoPago: "Efectivo",
};

export default function CheckoutModal({
  abierto,
  cerrar,
  confirmar,
  carrito,
  total,
  autenticado,
}: Props) {
  const [datos, setDatos] = useState(DATOS_INICIALES);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const dialogoRef = useDialogA11y<HTMLFormElement>(abierto, () => {
    if (!enviando) cerrar();
  });

  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);

  const actualizar = (campo: keyof typeof DATOS_INICIALES, valor: string) => {
    setDatos(anterior => ({ ...anterior, [campo]: valor }));
    setErrores(anterior => ({ ...anterior, [campo]: "" }));
    setError("");
  };

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError("");

    const nuevosErrores = validateCheckout(datos);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      const primerCampo = Object.keys(nuevosErrores)[0];
      document.getElementById(`checkout-${primerCampo}`)?.focus();
      return;
    }

    if (!autenticado) {
      setError(
        "Inicia sesión con una cuenta autorizada desde el enlace superior y vuelve a la tienda. Tu carrito se conserva."
      );
      return;
    }

    setEnviando(true);
    try {
      await confirmar({
        cliente: datos.nombre,
        telefono: datos.telefono,
        correo: datos.correo,
        direccion: datos.direccion,
        tipoEntrega: datos.tipoEntrega,
        metodoPago: datos.metodoPago,
      });
      setDatos(DATOS_INICIALES);
      setErrores({});
    } catch (err: any) {
      setError(getErrorMessage(err, "No se pudo registrar el pedido. Inténtalo nuevamente."));
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) return null;

  const esDelivery = datos.tipoEntrega === "Delivery";

  return (
    <div
      className="fixed inset-0 bg-black/50 flex justify-center items-start sm:items-center z-50 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget && !enviando) cerrar();
      }}
    >
      <form
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        aria-busy={enviando}
        tabIndex={-1}
        onSubmit={enviar}
        noValidate
        className="bg-white rounded-2xl w-full max-w-2xl p-5 sm:p-8 my-auto max-h-[94vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start gap-4 mb-5">
          <div>
            <h2 id="checkout-title" className="text-2xl sm:text-3xl font-bold text-red-700">
              Finalizar pedido
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {unidades} {unidades === 1 ? "producto" : "productos"} · Total{" "}
              <strong>{formatCurrency(total)}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => !enviando && cerrar()}
            disabled={enviando}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar el formulario de pedido"
          >
            ×
          </button>
        </div>

        {!autenticado && (
          <div
            className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
            role="status"
          >
            <strong>Se requiere una cuenta autorizada.</strong> El catálogo es público, pero el
            registro de pedidos usa el usuario del personal.{" "}
            <a href="#/admin/login" className="font-bold underline">
              Inicia sesión aquí
            </a>{" "}
            y vuelve a la tienda; el carrito se mantiene en esta pestaña.
          </div>
        )}

        <fieldset className="mb-5" disabled={enviando}>
          <legend className="font-bold text-lg mb-3">Datos de contacto</legend>

          <div className="mb-4">
            <label htmlFor="checkout-nombre" className="font-semibold">
              Nombre completo <span aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-nombre"
              name="nombre"
              autoComplete="name"
              maxLength={100}
              value={datos.nombre}
              onChange={evento => actualizar("nombre", evento.target.value)}
              className={`w-full border rounded-lg p-3 mt-2 ${
                errores.nombre ? "border-red-600" : ""
              }`}
              aria-invalid={Boolean(errores.nombre)}
              aria-describedby={errores.nombre ? "checkout-nombre-error" : undefined}
              required
            />
            {errores.nombre && (
              <p id="checkout-nombre-error" className="text-red-700 text-sm mt-1" role="alert">
                {errores.nombre}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-telefono" className="font-semibold">
                Teléfono / celular <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-telefono"
                name="telefono"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={9}
                placeholder="9XXXXXXXX"
                value={datos.telefono}
                onChange={evento =>
                  actualizar("telefono", evento.target.value.replace(/\D/g, ""))
                }
                className={`w-full border rounded-lg p-3 mt-2 ${
                  errores.telefono ? "border-red-600" : ""
                }`}
                aria-invalid={Boolean(errores.telefono)}
                aria-describedby={errores.telefono ? "checkout-telefono-error" : undefined}
                required
              />
              {errores.telefono && (
                <p id="checkout-telefono-error" className="text-red-700 text-sm mt-1" role="alert">
                  {errores.telefono}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-correo" className="font-semibold">
                Correo electrónico <span className="text-gray-500 font-normal">(opcional)</span>
              </label>
              <input
                id="checkout-correo"
                name="correo"
                type="email"
                autoComplete="email"
                maxLength={150}
                value={datos.correo}
                onChange={evento => actualizar("correo", evento.target.value)}
                className={`w-full border rounded-lg p-3 mt-2 ${
                  errores.correo ? "border-red-600" : ""
                }`}
                aria-invalid={Boolean(errores.correo)}
                aria-describedby={errores.correo ? "checkout-correo-error" : undefined}
              />
              {errores.correo && (
                <p id="checkout-correo-error" className="text-red-700 text-sm mt-1" role="alert">
                  {errores.correo}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className="mb-5" disabled={enviando}>
          <legend className="font-bold text-lg mb-3">Entrega y pago</legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-tipoEntrega" className="font-semibold">
                ¿Cómo lo recibes? <span aria-hidden="true">*</span>
              </label>
              <select
                id="checkout-tipoEntrega"
                name="tipoEntrega"
                value={datos.tipoEntrega}
                onChange={evento => actualizar("tipoEntrega", evento.target.value)}
                className="w-full border rounded-lg p-3 mt-2"
              >
                <option value="Delivery">Delivery a domicilio</option>
                <option value="Para llevar">Recojo en tienda</option>
              </select>
            </div>

            <div>
              <label htmlFor="checkout-metodoPago" className="font-semibold">
                Método de pago preferido
              </label>
              <select
                id="checkout-metodoPago"
                name="metodoPago"
                value={datos.metodoPago}
                onChange={evento => actualizar("metodoPago", evento.target.value)}
                className="w-full border rounded-lg p-3 mt-2"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Yape/Plin">Yape / Plin</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="checkout-direccion" className="font-semibold">
              {esDelivery ? "Dirección de entrega" : "Referencia para el recojo"}{" "}
              {esDelivery && <span aria-hidden="true">*</span>}
            </label>
            <textarea
              id="checkout-direccion"
              name="direccion"
              autoComplete="street-address"
              maxLength={200}
              rows={3}
              value={datos.direccion}
              onChange={evento => actualizar("direccion", evento.target.value)}
              className={`w-full border rounded-lg p-3 mt-2 ${
                errores.direccion ? "border-red-600" : ""
              }`}
              aria-invalid={Boolean(errores.direccion)}
              aria-describedby={
                errores.direccion ? "checkout-direccion-error" : "checkout-direccion-ayuda"
              }
              placeholder={
                esDelivery
                  ? "Calle, número, referencia del domicilio"
                  : "Ej. A nombre de María, recojo a las 20:00"
              }
            />
            {errores.direccion ? (
              <p id="checkout-direccion-error" className="text-red-700 text-sm mt-1" role="alert">
                {errores.direccion}
              </p>
            ) : (
              <p id="checkout-direccion-ayuda" className="text-gray-500 text-sm mt-1">
                {esDelivery
                  ? "Incluye una referencia para que el repartidor llegue más rápido."
                  : "Opcional. Nos ayuda a identificar tu pedido al momento de recogerlo."}
              </p>
            )}
          </div>
        </fieldset>

        <div className="rounded-xl bg-gray-50 p-4 mb-5">
          <p className="font-semibold mb-2">Resumen del pedido</p>
          <ul className="space-y-1 text-sm text-gray-700">
            {carrito.map(item => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.cantidad} × {item.nombre}
                </span>
                <span>{formatCurrency(item.precio * item.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between font-bold border-t mt-3 pt-3">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-red-800" role="alert">
            {error}
          </div>
        )}

        <p className="text-xs text-gray-500 mb-4">
          El pedido quedará registrado para preparación. El pago se coordina al recogerlo o al
          recibirlo. Los precios finales se validan en el servidor.
        </p>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={cerrar}
            disabled={enviando}
            className="px-6 py-3 rounded-lg border font-semibold"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={enviando || !autenticado}
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800 font-semibold disabled:bg-gray-400"
          >
            {enviando ? "Registrando pedido…" : `Confirmar pedido · ${formatCurrency(total)}`}
          </button>
        </div>

        {!autenticado && (
          <p className="text-xs text-amber-800 mt-2 text-right">
            El botón se habilita al iniciar sesión con una cuenta autorizada.
          </p>
        )}
      </form>
    </div>
  );
}
````

## `front-jose/src/page/home/components/Footer.tsx`

``tsx
import React from "react";

export default function Footer() {
  const anio = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div>
          <h2 className="text-2xl font-bold">🍕 FOCARELA</h2>
          <p className="mt-3 text-gray-300 text-sm">
            El auténtico sabor italiano en Abancay.
          </p>
        </div>

        <div className="text-sm text-gray-300">
          <h3 className="font-bold text-white mb-3">Horario</h3>
          <p>Lunes a domingo</p>
          <p>12:00 p. m. – 11:00 p. m.</p>
        </div>

        <div className="text-sm text-gray-300">
          <h3 className="font-bold text-white mb-3">Pedidos y acceso</h3>
          <p>Delivery y recojo en tienda.</p>
          <a href="#/admin/login" className="inline-block mt-2 underline hover:text-white">
            Acceso al personal
          </a>
        </div>
      </div>

      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {anio} Focarela. Todos los derechos reservados.
      </div>
    </footer>
  );
}
````

## `front-jose/src/page/home/components/Hero.tsx`

``tsx
import React from "react";

interface Props {
  cantidad: number;
  abrirCarrito: () => void;
  abrirPedidos: () => void;
  irAlMenu: () => void;
}

export default function Hero({
  cantidad,
  abrirCarrito,
  abrirPedidos,
  irAlMenu,
}: Props) {
  return (
    <>
      <header className="bg-white shadow sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3 px-4 sm:px-6 py-3">
          <a href="#/" className="flex items-center" aria-label="Ir al inicio de Focarela">
            <img
              src="/focarela.jpg"
              alt="Focarela Pizzería"
              className="h-14 sm:h-16 md:h-20 object-contain"
              width="220"
              height="80"
              decoding="async"
            />
          </a>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm sm:text-base" aria-label="Navegación de la tienda">
            <a href="#/admin/login" className="font-semibold hover:text-red-700 hidden sm:inline">
              Acceso al personal
            </a>

            <button
              type="button"
              onClick={irAlMenu}
              className="font-semibold hover:text-red-700 px-2 py-1"
            >
              Ver menú
            </button>

            <button
              type="button"
              onClick={abrirPedidos}
              className="font-semibold hover:text-red-700 px-2 py-1"
            >
              Pedidos
            </button>

            <button
              type="button"
              onClick={abrirCarrito}
              className="bg-red-700 text-white rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 hover:bg-red-800"
              aria-label={`Abrir mi pedido, ${cantidad} productos`}
            >
              Mi pedido
              <span className="bg-white text-red-700 min-w-7 h-7 px-1 rounded-full flex justify-center items-center font-bold">
                {cantidad}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-r from-red-700 to-red-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h1 className="text-white text-3xl sm:text-5xl font-bold leading-tight">
            El auténtico sabor italiano en Abancay
          </h1>

          <p className="text-red-100 mt-5 text-lg sm:text-xl">
            Pizzas artesanales preparadas al momento.
          </p>

          <div className="mt-10 sm:mt-12 flex flex-col sm:flex-row justify-center gap-4">
            <button
              type="button"
              onClick={irAlMenu}
              className="bg-white text-red-700 px-8 py-4 rounded-full font-bold hover:scale-105 transition"
            >
              🍕 Pedir delivery
            </button>

            <button
              type="button"
              onClick={irAlMenu}
              className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white hover:text-red-700 transition"
            >
              🛍️ Recojo en tienda
            </button>
          </div>

          <p className="text-red-100 text-sm mt-5">
            Elige tus productos y al final indica si lo quieres con delivery o para recoger.
          </p>
        </div>
      </section>
    </>
  );
}
````

## `front-jose/src/page/home/components/OrdersModal.tsx`

``tsx
import React, { useEffect, useMemo, useState } from "react";
import { listarPedidos } from "../../../api/pedido/apipedido";
import { useAuth } from "../../../context/AuthContext";
import { formatCurrency, formatDateTime } from "../../../utils/format";
import { getErrorMessage } from "../../../utils/errors";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
}

export default function OrdersModal({ abierto, cerrar }: Props) {
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const { autenticado } = useAuth();
  const dialogoRef = useDialogA11y<HTMLElement>(abierto, cerrar);

  useEffect(() => {
    if (!abierto) return undefined;

    if (!autenticado) {
      setPedidos([]);
      setError("Inicia sesión con una cuenta autorizada para consultar los pedidos.");
      setCargando(false);
      return undefined;
    }

    let activo = true;
    setCargando(true);
    setError("");

    listarPedidos()
      .then(data => {
        if (!activo) return;
        setPedidos(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        if (!activo) return;
        setPedidos([]);
        setError(getErrorMessage(err, "No se pudieron consultar los pedidos."));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [abierto, autenticado, recarga]);

  const recientes = useMemo(
    () =>
      [...pedidos]
        .sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime())
        .slice(0, 20),
    [pedidos]
  );

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-center items-start sm:items-center z-50 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <section
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="orders-title"
        aria-busy={cargando}
        tabIndex={-1}
        className="bg-white rounded-2xl w-full max-w-3xl p-5 sm:p-8 my-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start gap-4 mb-6">
          <div>
            <h2 id="orders-title" className="text-2xl sm:text-3xl font-bold">
              Pedidos registrados
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Vista del personal: últimos 20 pedidos del sistema.
            </p>
          </div>
          <button
            type="button"
            onClick={cerrar}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar la lista de pedidos"
          >
            ×
          </button>
        </div>

        {!autenticado ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900" role="status">
            <p>Este listado pertenece al panel interno.</p>
            <a href="#/admin/login" className="font-bold underline">
              Inicia sesión con una cuenta autorizada
            </a>
            .
          </div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRecarga(valor => valor + 1)}
              className="mt-2 underline font-bold"
            >
              Reintentar
            </button>
          </div>
        ) : cargando ? (
          <p className="text-center text-gray-500 py-12" role="status">
            Cargando pedidos…
          </p>
        ) : recientes.length === 0 ? (
          <p className="text-center text-gray-500 py-12">No hay pedidos registrados.</p>
        ) : (
          <div className="space-y-4">
            {recientes.map(pedido => (
              <article className="border rounded-xl p-4 sm:p-5" key={pedido.idPedido}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-bold">
                    Pedido #{pedido.numOrden ?? String(pedido.idPedido || "").slice(0, 8)}
                  </h3>
                  <span className="text-orange-700 font-semibold">{pedido.estado || "Pendiente"}</span>
                </div>

                <p className="text-sm text-gray-500 mb-3">
                  {formatDateTime(pedido.fecha)}
                  {pedido.tipoEntrega ? ` · ${pedido.tipoEntrega}` : ""}
                </p>

                {Array.isArray(pedido.detalles) && pedido.detalles.length > 0 && (
                  <ul className="space-y-1 text-gray-700 text-sm">
                    {pedido.detalles.map((item: any, index: number) => (
                      <li key={item.idDetalle || index}>
                        {item.cantidad} × {item.productoNombre || item.nombre || "Producto"}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex justify-end mt-3 font-bold">
                  {formatCurrency(pedido.total)}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
````

## `front-jose/src/page/home/components/OrderSuccessModal.tsx`

``tsx
import React from "react";
import { formatCurrency, formatDateTime } from "../../../utils/format";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  pedido?: any;
}

export default function OrderSuccess({ abierto, cerrar, pedido }: Props) {
  const dialogoRef = useDialogA11y(abierto, cerrar);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        tabIndex={-1}
        className="bg-white rounded-2xl w-full max-w-lg p-6 sm:p-10 text-center"
      >
        <div className="text-6xl mb-4" aria-hidden="true">
          ✅
        </div>

        <h2 id="order-success-title" className="text-2xl sm:text-3xl font-bold text-green-700 mb-3">
          ¡Pedido registrado!
        </h2>

        <p className="text-gray-600 mb-6">
          Gracias por comprar en FOCARELA. El equipo ya puede ver tu pedido y comenzar a prepararlo.
        </p>

        {pedido && (
          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
            <p className="font-bold">
              Pedido #{pedido.numOrden ?? String(pedido.idPedido || "").slice(0, 8)}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              {pedido.fecha ? formatDateTime(pedido.fecha) : ""}
            </p>

            {Array.isArray(pedido.detalles) && pedido.detalles.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-gray-700">
                {pedido.detalles.map((item: any, index: number) => (
                  <li key={item.idDetalle || index}>
                    {item.cantidad} × {item.productoNombre || item.nombre || "Producto"}
                  </li>
                ))}
              </ul>
            )}

            <p className="font-bold mt-3">Total: {formatCurrency(pedido.total)}</p>
            {pedido.tipoEntrega && (
              <p className="text-sm text-gray-600">Entrega: {pedido.tipoEntrega}</p>
            )}
          </div>
        )}

        <p className="text-xs text-gray-500 mb-6">
          El pago se coordina al recoger o recibir el pedido.
        </p>

        <button
          type="button"
          onClick={cerrar}
          className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold"
        >
          Volver al menú
        </button>
      </div>
    </div>
  );
}
````

## `front-jose/src/page/home/components/ProductCard.tsx`

``tsx
import React, { useState } from "react";
import { Producto } from "../home";
import { formatCurrency } from "../../../utils/format";

interface Props {
  producto: Producto;
  agregarProducto: (producto: Producto) => void;
}

const IMAGEN_FALLBACK = "/focarela.jpg";

export default function ProductCard({ producto, agregarProducto }: Props) {
  const [imagen, setImagen] = useState(producto.imagen || IMAGEN_FALLBACK);

  return (
    <article className="bg-white rounded-3xl shadow-lg overflow-hidden hover:shadow-xl duration-300 flex flex-col">
      <div className="h-52 overflow-hidden bg-gray-100">
        <img
          src={imagen || IMAGEN_FALLBACK}
          alt={producto.nombre}
          className="w-full h-full object-cover hover:scale-105 duration-300"
          loading="lazy"
          decoding="async"
          onError={() => setImagen(IMAGEN_FALLBACK)}
        />
      </div>

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        <h3 className="text-xl sm:text-2xl font-bold text-gray-800">{producto.nombre}</h3>

        <p className="text-gray-500 mt-2 text-sm sm:text-base flex-1">
          {producto.descripcion}
        </p>

        <div className="flex justify-between items-center gap-3 mt-6">
          <span className="text-xl sm:text-2xl font-bold text-red-700">
            {formatCurrency(producto.precio)}
          </span>

          <button
            type="button"
            onClick={() => agregarProducto(producto)}
            className="bg-red-700 hover:bg-red-800 text-white px-4 sm:px-6 py-3 rounded-xl font-semibold"
            aria-label={`Agregar ${producto.nombre} al pedido`}
          >
            Agregar
          </button>
        </div>
      </div>
    </article>
  );
}
````

## `front-jose/src/page/home/components/ProductGrid.tsx`

``tsx
import React from "react";
import ProductCard from "./ProductCard";
import { Producto } from "../home";

interface Props {
  productos: Producto[];
  agregarProducto: (producto: Producto) => void;
  cargando?: boolean;
  error?: string;
  onReintentar?: () => void;
  categoriaActiva?: string;
  categorias?: Array<{ idCategoria: string; nombre: string }>;
}

export default function ProductGrid({
  productos,
  agregarProducto,
  cargando = false,
  error = "",
  onReintentar,
  categoriaActiva = "todos",
  categorias = [],
}: Props) {
  const categoria = categorias.find(item => item.idCategoria === categoriaActiva);

  return (
    <section id="menu" className="max-w-7xl mx-auto py-10 sm:py-14 px-4 sm:px-6 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Nuestro menú</h2>
          <p className="text-gray-500 mt-1">
            {categoriaActiva === "todos"
              ? "Todos los productos disponibles"
              : categoria?.nombre || "Productos filtrados"}
          </p>
        </div>
        <span className="text-sm text-gray-500">
          {productos.length} {productos.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      {error && (
        <div className="catalog-error" role="alert">
          <p>{error}</p>
          {onReintentar && (
            <button
              type="button"
              onClick={onReintentar}
              className="mt-2 underline font-bold"
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {cargando ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-live="polite">
          {[1, 2, 3].map(item => (
            <div key={item} className="bg-white rounded-3xl border overflow-hidden animate-pulse">
              <div className="h-52 bg-gray-200" />
              <div className="p-6 space-y-3">
                <div className="h-5 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-100 rounded" />
                <div className="h-3 bg-gray-100 rounded w-4/5" />
              </div>
            </div>
          ))}
          <span className="sr-only">Cargando el catálogo…</span>
        </div>
      ) : productos.length === 0 && !error ? (
        <p className="py-12 text-center text-gray-500">
          No hay productos disponibles para esta categoría.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productos.map(producto => (
            <ProductCard
              key={producto.id}
              producto={producto}
              agregarProducto={agregarProducto}
            />
          ))}
        </div>
      )}
    </section>
  );
}
````

## `front-jose/src/page/home/home.tsx`

``tsx
import React, { useEffect, useMemo, useState } from "react";

import Hero from "./components/Hero";
import CategoryFilter from "./components/CategoryFilter";
import ProductGrid from "./components/ProductGrid";
import Footer from "./components/Footer";

import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderSuccess from "./components/OrderSuccessModal";
import OrdersModal from "./components/OrdersModal";
import { listarProductos } from "../../api/producto/apiproducto";
import { listarCategorias } from "../../api/categoriap/apicategoriap";
import { crearCliente, listarClientes } from "../../api/cliente/apicliente";
import { crearPedido } from "../../api/pedido/apipedido";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/errors";

const CARRITO_KEY = "focarela_carrito";

export interface Producto {
  id: string | number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
  categoria: string;
}

export interface ItemCarrito {
  id: string | number;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  tamano: string;
}

export interface CheckoutDatos {
  cliente: string;
  telefono: string;
  correo: string;
  direccion: string;
  tipoEntrega: string;
  metodoPago: string;
}

function leerCarritoGuardado(): ItemCarrito[] {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CARRITO_KEY) || "[]");
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
}

export default function Home() {
  const { usuario, autenticado } = useAuth();

  const [categoria, setCategoria] = useState("todos");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Array<{ idCategoria: string; nombre: string }>>([]);
  const [catalogoError, setCatalogoError] = useState("");
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [recarga, setRecarga] = useState(0);

  const [carrito, setCarrito] = useState<ItemCarrito[]>(leerCarritoGuardado);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState(false);
  const [ultimoPedido, setUltimoPedido] = useState<any>(null);
  const [misPedidosAbierto, setMisPedidosAbierto] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarCatalogo() {
      setCargandoCatalogo(true);
      try {
        const [data, categories] = await Promise.all([listarProductos(), listarCategorias()]);
        if (!activo) return;

        if (!Array.isArray(data) || !Array.isArray(categories)) {
          throw new Error("El servidor devolvió un catálogo con un formato inesperado.");
        }

        setCategorias(categories.filter((item: any) => item?.idCategoria && item?.nombre));

        const prodsMapeados: Producto[] = data
          .filter((p: any) => p?.estado)
          .map((p: any) => ({
            id: p.idProducto,
            nombre: p.nombre || "Producto",
            descripcion: p.descripcion || "Preparado al momento con ingredientes frescos.",
            precio: Number(p.precio || 0),
            imagen:
              p.imagen ||
              "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
            categoria: p.idCategoria || p.categoria?.idCategoria || "",
          }));

        setProductos(prodsMapeados);
        setCatalogoError("");
      } catch (error: any) {
        if (!activo) return;
        setProductos([]);
        setCatalogoError(
          getErrorMessage(error, "No se pudo cargar el catálogo. Revisa tu conexión e inténtalo de nuevo.")
        );
      } finally {
        if (activo) setCargandoCatalogo(false);
      }
    }

    cargarCatalogo();
    return () => {
      activo = false;
    };
  }, [recarga]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CARRITO_KEY, JSON.stringify(carrito));
    } catch {
      // Si el navegador bloquea el almacenamiento, el carrito sigue funcionando en memoria.
    }
  }, [carrito]);

  const productosFiltrados = useMemo(
    () =>
      categoria === "todos"
        ? productos
        : productos.filter(producto => producto.categoria === categoria),
    [productos, categoria]
  );

  const total = useMemo(
    () => carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0),
    [carrito]
  );

  const unidades = useMemo(
    () => carrito.reduce((suma, item) => suma + item.cantidad, 0),
    [carrito]
  );

  const agregarProducto = (producto: Producto) => {
    setCarrito(anterior => {
      const existente = anterior.find(item => String(item.id) === String(producto.id));
      if (existente) {
        return anterior.map(item =>
          String(item.id) === String(producto.id)
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [
        ...anterior,
        {
          id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          imagen: producto.imagen,
          cantidad: 1,
          tamano: "Estándar",
        },
      ];
    });
  };

  const cambiarCantidad = (id: string | number, delta: number) => {
    setCarrito(anterior =>
      anterior
        .map(item =>
          String(item.id) === String(id)
            ? { ...item, cantidad: Math.max(item.cantidad + delta, 0) }
            : item
        )
        .filter(item => item.cantidad > 0)
    );
  };

  const quitarProducto = (id: string | number) => {
    setCarrito(anterior => anterior.filter(item => String(item.id) !== String(id)));
  };

  const vaciarCarrito = () => setCarrito([]);

  const irAlMenu = () => {
    const seccion = document.getElementById("menu");
    if (seccion) seccion.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleConfirmarPedido = async (datos: CheckoutDatos) => {
    if (!autenticado || !usuario?.idUsuario) {
      throw new Error("Inicia sesión con una cuenta autorizada para registrar pedidos.");
    }
    if (!carrito.length) {
      throw new Error("Agrega al menos un producto antes de confirmar.");
    }
    if (carrito.some(item => !productos.some(p => String(p.id) === String(item.id)))) {
      throw new Error("El carrito contiene productos que ya no están disponibles. Actualiza el menú.");
    }

    const telefono = datos.telefono.trim();
    const clientesDb = await listarClientes();
    const cliExistente = (clientesDb || []).find(
      (cliente: any) => String(cliente.telefono || "").trim() === telefono
    );

    let idClienteDb = cliExistente?.idCliente;

    if (!idClienteDb) {
      const nuevoCliente = await crearCliente({
        nombre: datos.cliente.trim(),
        telefono,
        correo: datos.correo.trim() || undefined,
        direccion: datos.direccion.trim() || undefined,
      });
      idClienteDb = nuevoCliente?.idCliente;
    }

    if (!idClienteDb) {
      throw new Error("El servidor no devolvió el identificador del cliente.");
    }

    const pedido = await crearPedido({
      idCliente: idClienteDb,
      idUsuario: usuario.idUsuario,
      estado: "Pendiente",
      tipoEntrega: datos.tipoEntrega,
      metodoPago: datos.metodoPago,
      referencia: datos.direccion.trim() || null,
      detalles: carrito.map(item => ({
        idProducto: String(item.id),
        cantidad: item.cantidad,
      })),
    });

    if (!pedido?.idPedido) {
      throw new Error(
        (pedido?.listMessage || []).join(" ") || "El servidor no confirmó el pedido."
      );
    }

    const totalServidor = Number(pedido.total);
    setUltimoPedido({
      ...pedido,
      total: Number.isFinite(totalServidor) && totalServidor > 0 ? totalServidor : total,
      tipoEntrega: datos.tipoEntrega,
      metodoPago: datos.metodoPago,
      fecha: pedido.fecha || new Date().toISOString(),
    });
    setCheckoutAbierto(false);
    setCarrito([]);
    setPedidoConfirmado(true);
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <Hero
        cantidad={unidades}
        abrirCarrito={() => setCarritoAbierto(true)}
        abrirPedidos={() => setMisPedidosAbierto(true)}
        irAlMenu={irAlMenu}
      />

      {!autenticado && (
        <div className="store-notice" role="status">
          Para registrar un pedido se necesita una cuenta autorizada.{" "}
          <a href="#/admin/login">Inicia sesión con el personal</a> y vuelve a la tienda; tu
          carrito se conserva en esta pestaña.
        </div>
      )}

      <CategoryFilter
        categoria={categoria}
        setCategoria={setCategoria}
        categorias={categorias}
      />

      <ProductGrid
        productos={productosFiltrados}
        agregarProducto={agregarProducto}
        cargando={cargandoCatalogo}
        error={catalogoError}
        onReintentar={() => setRecarga(valor => valor + 1)}
        categoriaActiva={categoria}
        categorias={categorias}
      />

      <Footer />

      <CartDrawer
        abierto={carritoAbierto}
        cerrar={() => setCarritoAbierto(false)}
        carrito={carrito}
        total={total}
        autenticado={autenticado}
        cambiarCantidad={cambiarCantidad}
        quitarProducto={quitarProducto}
        vaciarCarrito={vaciarCarrito}
        irAPagar={() => {
          setCarritoAbierto(false);
          setCheckoutAbierto(true);
        }}
      />

      <CheckoutModal
        abierto={checkoutAbierto}
        cerrar={() => setCheckoutAbierto(false)}
        carrito={carrito}
        total={total}
        autenticado={autenticado}
        confirmar={handleConfirmarPedido}
      />

      <OrderSuccess
        abierto={pedidoConfirmado}
        pedido={ultimoPedido}
        cerrar={() => setPedidoConfirmado(false)}
      />

      <OrdersModal
        abierto={misPedidosAbierto}
        cerrar={() => setMisPedidosAbierto(false)}
      />
    </div>
  );
}
````

## `front-jose/src/pages/Pedidos/Pedidos.js`

``javascript
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import './Pedidos.css';

import { listarProductos } from '../../api/producto/apiproducto';
import { listarClientes, crearCliente } from '../../api/cliente/apicliente';

import {
  crearPedido,
  listarPedidos,
  actualizarPedido
} from '../../api/pedido/apipedido';

import {
  crearVenta,
  listarVentas
} from '../../api/venta/apiventa';

import {
  obtenerComprobantePorVenta,
  abrirPdfComprobante
} from '../../api/comprobante/apicomprobante';

import { useAuth } from '../../context/AuthContext';
import { formatCurrency, normalizeText, todayISO } from '../../utils/format';

// ==========================================
// CONSTANTES Y FUNCIONES AUXILIARES
// ==========================================

const ESTADOS = {
  Pendiente: {
    siguiente: 'En cocina',
    accion: 'Iniciar preparación'
  },
  'En cocina': {
    siguiente: 'Listo',
    accion: 'Marcar como listo'
  },
  Listo: {
    siguiente: 'Entregado',
    accion: 'Entregar pedido'
  }
};

const FORMULARIO_INICIAL = {
  idCliente: '',
  tipo: 'Salón',
  metodoPago: 'Efectivo',
  comprobante: 'Boleta',
  referencia: '',
  dniCliente: '',
  rucCliente: '',
  razonSocialCliente: '',
  nombreClienteNuevo: '',
  telefonoClienteNuevo: ''
};

const normalizar = normalizeText;

const formatoOrden = numero =>
  numero == null
    ? 'Sin número'
    : `PED-${String(numero).padStart(3, '0')}`;

const soles = valor => {
  if (valor == null || !Number.isFinite(Number(valor))) {
    return '—';
  }

  return formatCurrency(valor);
};

const fechaActual = todayISO;

const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  const fechaValida = new Date(texto);

  return Number.isNaN(fechaValida.getTime())
    ? 'Fecha no disponible'
    : fechaValida.toLocaleString('es-PE');
};

const obtenerDatos = respuesta =>
  respuesta?.data ?? respuesta;

function mensajeError(error) {
  const datos = error.response?.data;

  if (error.response?.status === 401) {
    return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
  }

  if (error.response?.status === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (error.request && !error.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  return (
    (Array.isArray(datos?.listMessage)
      ? datos.listMessage.join(' ')
      : null) ||
    datos?.message ||
    error.message ||
    'Ocurrió un error inesperado.'
  );
}

function validarRespuesta(respuesta) {
  const datos = obtenerDatos(respuesta);

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.error ||
    datos?.success === false
  ) {
    throw new Error(
      (Array.isArray(datos?.listMessage)
        ? datos.listMessage.join(' ')
        : null) ||
      datos?.message ||
      'El servidor rechazó la operación.'
    );
  }

  return datos;
}

function validarLista(respuesta) {
  const datos = validarRespuesta(respuesta);

  if (!Array.isArray(datos)) {
    throw new Error('El servidor devolvió información inválida.');
  }

  return datos;
}

function iconoProducto(producto) {
  const texto = normalizar(
    `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
  );

  if (/bebida|gaseosa|coca|inca kola|jugo|agua/.test(texto)) {
    return '🥤';
  }

  if (/hamburguesa/.test(texto)) return '🍔';
  if (/papas/.test(texto)) return '🍟';
  if (/pasta|lasana|espagueti/.test(texto)) return '🍝';
  if (/postre|helado/.test(texto)) return '🍨';
  if (/pizza/.test(texto)) return '🍕';

  return '🍽️';
}

// ==========================================
// COMPONENTE MODAL ACCESIBLE
// ==========================================

function Modal({
  titulo,
  children,
  cerrar,
  ocupado = false
}) {
  const modalRef = useRef(null);

  useEffect(() => {
    const elementoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    modalRef.current?.focus();

    return () => {
      document.body.style.overflow = overflowAnterior;

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, []);

  useEffect(() => {
    function manejarTeclado(evento) {
      if (evento.key === 'Escape' && !ocupado) {
        cerrar();
      }

      if (evento.key !== 'Tab') return;

      const modal = modalRef.current;

      const elementos = modal?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href]'
      );

      if (!elementos?.length) {
        evento.preventDefault();
        return;
      }

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (
        evento.shiftKey &&
        (
          document.activeElement === primero ||
          document.activeElement === modal
        )
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        document.activeElement === ultimo
      ) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [cerrar, ocupado]);

  return (
    <div className="pedido-modal-overlay">
      <section
        className="pedido-modal"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        ref={modalRef}
        tabIndex={-1}
      >
        <header className="pedido-modal-header">
          <h2>{titulo}</h2>

          <button
            type="button"
            className="pedido-cerrar"
            onClick={cerrar}
            disabled={ocupado}
            aria-label="Cerrar ventana"
          >
            ×
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Pedidos() {
  const { usuario } = useAuth();

  const rol = normalizar(usuario?.rol)
    .replace(/^role_/, '');

  const esCocina = rol === 'cocina';

  const puedeRegistrar = [
    'admin',
    'administrador',
    'cajero'
  ].includes(rol);

  const puedeGestionar = puedeRegistrar || esCocina;

  const [vista, setVista] = useState(
    esCocina ? 'activos' : 'nuevo'
  );

  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
  const [carrito, setCarrito] = useState([]);

  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL
  });

  const [busqueda, setBusqueda] = useState('');
  const [busquedaPedido, setBusquedaPedido] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const [cargando, setCargando] = useState(true);
  const [cargandoActivos, setCargandoActivos] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorActivos, setErrorActivos] = useState('');
  const [erroresFormulario, setErroresFormulario] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [pedidoOcupado, setPedidoOcupado] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const [modal, setModal] = useState(null);
  const [pedidoRegistrado, setPedidoRegistrado] = useState(null);
  const [comprobanteActivo, setComprobanteActivo] = useState(null);

  const [procesandoPdf, setProcesandoPdf] = useState(false);
  const [errorPdf, setErrorPdf] = useState('');

  const [requiereRevision, setRequiereRevision] = useState(false);

  const bloqueoRegistro = useRef(false);
  const bloqueoAccion = useRef(false);
  const bloqueoPdf = useRef(false);
  const bloqueoCargaActivos = useRef(false);

  const clienteNuevo = formulario.idCliente === '__nuevo__';

  const formularioBloqueado = enviando || requiereRevision;

  const avisar = (texto, tipo = 'error') => {
    setMensaje({ texto, tipo });
  };

  const notificarActualizacion = () => {
    window.dispatchEvent(
      new CustomEvent('focarela:pedidos-actualizados')
    );
  };

  const cerrarModal = useCallback(() => {
    setModal(null);
    setErrorPdf('');
  }, []);

  function cambiarCampo(campo, valor) {
    setFormulario(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErroresFormulario(anterior => ({
      ...anterior,
      [campo]: undefined
    }));
  }

  function limpiarPedido() {
    setCarrito([]);
    setFormulario({ ...FORMULARIO_INICIAL });
    setErroresFormulario({});
  }

  // ==========================================
  // CARGA DE INFORMACIÓN
  // ==========================================

  const cargarDatosIniciales = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');

    try {
      if (esCocina) {
        const respuestaClientes = await listarClientes();

        setClientes(validarLista(respuestaClientes));
        return;
      }

      const [respuestaProductos, respuestaClientes] =
        await Promise.all([
          listarProductos(),
          listarClientes()
        ]);

      const listaProductos = validarLista(respuestaProductos);

      setProductos(
        listaProductos.filter(producto => {
          const estado = normalizar(producto.estado);

          return (
            producto.estado === true ||
            producto.estado === 1 ||
            estado === 'true' ||
            estado === 'activo' ||
            estado === '1'
          );
        })
      );

      setClientes(validarLista(respuestaClientes));

    } catch (error) {
      setErrorCarga(mensajeError(error));

    } finally {
      setCargando(false);
    }
  }, [esCocina]);

  const cargarPedidosActivos = useCallback(async () => {
    if (bloqueoCargaActivos.current) return;

    bloqueoCargaActivos.current = true;

    setCargandoActivos(true);
    setErrorActivos('');

    try {
      const respuesta = await listarPedidos();

      const datos = validarLista(respuesta);

      const activos = datos
        .filter(pedido =>
          Object.prototype.hasOwnProperty.call(
            ESTADOS,
            pedido.estado
          )
        )
        .sort(
          (a, b) =>
            String(a.fecha || '').localeCompare(
              String(b.fecha || '')
            )
        );

      setPedidosActivos(activos);

    } catch (error) {
      setErrorActivos(mensajeError(error));

    } finally {
      bloqueoCargaActivos.current = false;
      setCargandoActivos(false);
    }
  }, []);

  useEffect(() => {
    if (!puedeGestionar) return;

    if (esCocina) {
      setVista('activos');
    }

    cargarDatosIniciales();

  }, [
    esCocina,
    puedeGestionar,
    cargarDatosIniciales
  ]);

  useEffect(() => {
    if (vista !== 'activos' || !puedeGestionar) return;

    cargarPedidosActivos();

    const actualizar = () => {
      if (!bloqueoAccion.current) {
        cargarPedidosActivos();
      }
    };

    window.addEventListener(
      'focarela:pedidos-actualizados',
      actualizar
    );

    const intervalo = window.setInterval(() => {
      if (!document.hidden) {
        actualizar();
      }
    }, 30000);

    return () => {
      window.clearInterval(intervalo);

      window.removeEventListener(
        'focarela:pedidos-actualizados',
        actualizar
      );
    };

  }, [
    vista,
    puedeGestionar,
    cargarPedidosActivos
  ]);

  // ==========================================
  // BÚSQUEDAS Y CÁLCULOS
  // ==========================================

  function nombreCliente(pedido) {
    return (
      pedido.clienteNombre ||
      pedido.cliente?.nombre ||
      clientes.find(cliente =>
        String(cliente.idCliente) === String(pedido.idCliente)
      )?.nombre ||
      'Cliente no identificado'
    );
  }

  const nombreClienteActual = clienteNuevo
    ? formulario.nombreClienteNuevo.trim()
    : clientes.find(cliente =>
        String(cliente.idCliente) ===
        String(formulario.idCliente)
      )?.nombre || 'Sin seleccionar';

  const productosVisibles = productos.filter(producto =>
    normalizar(
      `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
    ).includes(normalizar(busqueda))
  );

  const pedidosVisibles = pedidosActivos.filter(pedido => {
    const coincideBusqueda = [
      formatoOrden(pedido.numOrden),
      nombreCliente(pedido),
      pedido.referencia,
      pedido.tipoEntrega,
      pedido.estado
    ].some(valor =>
      normalizar(valor).includes(normalizar(busquedaPedido))
    );

    const coincideEstado =
      filtroEstado === 'todos' ||
      pedido.estado === filtroEstado;

    return coincideBusqueda && coincideEstado;
  });

  const cantidadProductos = carrito.reduce(
    (cantidad, producto) => cantidad + producto.cantidad,
    0
  );

  const totalCentimos = carrito.reduce(
    (suma, producto) =>
      suma +
      Math.round(Number(producto.precio) * 100) *
      producto.cantidad,
    0
  );

  const total = totalCentimos / 100;

  // ==========================================
  // CARRITO
  // ==========================================

  function agregarProducto(producto) {
    if (formularioBloqueado || !puedeRegistrar) return;

    if (
      producto.precio == null ||
      !Number.isFinite(Number(producto.precio)) ||
      Number(producto.precio) < 0
    ) {
      avisar('El producto no tiene un precio válido.');
      return;
    }

    setCarrito(anterior => {
      const existe = anterior.find(
        item => item.idProducto === producto.idProducto
      );

      if (existe) {
        return anterior.map(item =>
          item.idProducto === producto.idProducto
            ? {
                ...item,
                cantidad: item.cantidad + 1
              }
            : item
        );
      }

      return [
        ...anterior,
        { ...producto, cantidad: 1 }
      ];
    });

    setErroresFormulario(anterior => ({
      ...anterior,
      carrito: undefined
    }));
  }

  function cambiarCantidad(idProducto, cambio) {
    if (formularioBloqueado) return;

    setCarrito(anterior =>
      anterior.map(producto =>
        producto.idProducto === idProducto
          ? {
              ...producto,
              cantidad: Math.max(
                1,
                producto.cantidad + cambio
              )
            }
          : producto
      )
    );
  }

  function quitarProducto(idProducto) {
    if (formularioBloqueado) return;

    setCarrito(anterior =>
      anterior.filter(
        producto => producto.idProducto !== idProducto
      )
    );
  }

  function cambiarVista(nuevaVista) {
    if (enviando) return;
    if (nuevaVista === 'nuevo' && !puedeRegistrar) return;

    setMensaje(null);
    setVista(nuevaVista);
  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  function validarPedido() {
    const errores = {};

    if (!puedeRegistrar) {
      avisar('No tienes permisos para registrar pedidos.');
      return false;
    }

    if (requiereRevision) {
      avisar('Primero debes revisar la operación anterior.');
      return false;
    }

    if (!usuario?.idUsuario) {
      avisar('Tu sesión no es válida.');
      return false;
    }

    if (!carrito.length) {
      errores.carrito = 'Agrega al menos un producto.';
    }

    if (!Number.isFinite(total) || total <= 0) {
      errores.carrito = 'El total del pedido debe ser mayor a cero.';
    }

    if (!formulario.idCliente) {
      errores.idCliente = 'Selecciona un cliente.';
    }

    if (clienteNuevo) {
      if (!formulario.nombreClienteNuevo.trim()) {
        errores.nombreClienteNuevo =
          'Ingresa el nombre del cliente.';
      }

      if (!/^\d{9}$/.test(formulario.telefonoClienteNuevo)) {
        errores.telefonoClienteNuevo =
          'Ingresa un teléfono de 9 dígitos.';
      }
    }

    if (
      formulario.tipo === 'Delivery' &&
      !formulario.referencia.trim()
    ) {
      errores.referencia =
        'Ingresa la dirección y referencia de entrega.';
    }

    if (
      formulario.comprobante === 'Ticket' &&
      !/^\d{8}$/.test(formulario.dniCliente)
    ) {
      errores.dniCliente = 'Ingresa un DNI de 8 dígitos.';
    }

    if (formulario.comprobante === 'Factura') {
      if (!/^\d{11}$/.test(formulario.rucCliente)) {
        errores.rucCliente = 'Ingresa un RUC de 11 dígitos.';
      }

      if (!formulario.razonSocialCliente.trim()) {
        errores.razonSocialCliente =
          'Ingresa la razón social.';
      }
    }

    setErroresFormulario(errores);

    if (Object.keys(errores).length > 0) {
      avisar('Revisa los campos señalados antes de continuar.');

      window.requestAnimationFrame(() => {
        const campo = Object.keys(errores)[0];

        document.getElementById(`pedido-${campo}`)?.focus();
      });

      return false;
    }

    setMensaje(null);
    return true;
  }

  function solicitarConfirmacion() {
    if (validarPedido()) {
      setModal('confirmacion');
    }
  }

  // ==========================================
  // REGISTRAR PEDIDO Y VENTA
  // ==========================================

  async function registrarPedido() {
    if (bloqueoRegistro.current || !validarPedido()) return;

    bloqueoRegistro.current = true;

    setEnviando(true);
    setModal(null);
    setMensaje(null);
    setComprobanteActivo(null);

    let pedidoGuardado = null;
    let solicitudEnviada = false;

    try {
      let clienteId = formulario.idCliente;

      if (clienteNuevo) {
        const respuestaCliente = await crearCliente({
          nombre: formulario.nombreClienteNuevo.trim(),
          telefono: formulario.telefonoClienteNuevo
        });

        const cliente = validarRespuesta(respuestaCliente);

        if (!cliente?.idCliente) {
          throw new Error(
            'No se recibió el identificador del cliente.'
          );
        }

        clienteId = cliente.idCliente;

        setClientes(anterior => [
          ...anterior,
          {
            ...cliente,
            nombre:
              cliente.nombre ||
              formulario.nombreClienteNuevo.trim()
          }
        ]);

        cambiarCampo('idCliente', clienteId);
      }

      solicitudEnviada = true;

      const respuestaPedido = await crearPedido({
        idCliente: clienteId,
        idUsuario: usuario.idUsuario,
        estado: 'Pendiente',
        tipoEntrega: formulario.tipo,
        metodoPago: formulario.metodoPago,
        referencia: formulario.referencia.trim() || null,

        detalles: carrito.map(producto => ({
          idProducto: producto.idProducto,
          cantidad: producto.cantidad
        }))
      });

      const pedido = validarRespuesta(respuestaPedido);

      if (!pedido?.idPedido) {
        throw new Error(
          'No se pudo confirmar el registro del pedido.'
        );
      }

      pedidoGuardado = pedido;

      const totalBackend = Number(pedido.total);

      if (
        pedido.total == null ||
        !Number.isFinite(totalBackend) ||
        totalBackend <= 0
      ) {
        throw new Error(
          'El servidor no devolvió un total válido.'
        );
      }

      if (
        Math.round(totalBackend * 100) !== totalCentimos
      ) {
        throw new Error(
          'El precio del pedido cambió. Revisa el cobro en Caja.'
        );
      }

      const respuestaVenta = await crearVenta({
        idPedido: pedido.idPedido,
        fechaVenta: fechaActual(),
        total: totalBackend,
        metodoPago: formulario.metodoPago,
        estadoPago: 'PAGADO',
        tipoComprobante: formulario.comprobante.toUpperCase(),

        ...(formulario.comprobante === 'Ticket'
          ? {
              nombreCliente: nombreClienteActual,
              dniCliente: formulario.dniCliente
            }
          : {}),

        ...(formulario.comprobante === 'Factura'
          ? {
              razonSocialCliente:
                formulario.razonSocialCliente.trim(),
              rucCliente: formulario.rucCliente
            }
          : {})
      });

      const venta = validarRespuesta(respuestaVenta);

      const idVenta =
        venta?.idVenta ||
        venta?.venta?.idVenta ||
        venta?.data?.idVenta;

      if (!idVenta) {
        throw new Error(
          'No se pudo confirmar el registro de la venta.'
        );
      }

      setPedidoRegistrado({
        ...pedido,
        idVenta,
        total: totalBackend
      });

      limpiarPedido();
      notificarActualizacion();

      try {
        const respuestaComprobante =
          await obtenerComprobantePorVenta(idVenta);

        const documento = validarRespuesta(
          respuestaComprobante
        );

        if (!documento?.idComprobante) {
          throw new Error('Comprobante no disponible.');
        }

        setComprobanteActivo({
          ...documento,
          numOrden: pedido.numOrden
        });

      } catch (error) {
        avisar(
          'El pedido y el pago fueron registrados. ' +
          'Consulta el comprobante desde Caja o Comprobantes.',
          'advertencia'
        );
      }

      setModal('exito');

    } catch (error) {
      if (pedidoGuardado) {
        limpiarPedido();
        notificarActualizacion();

        setRequiereRevision(true);

        avisar(
          `${formatoOrden(pedidoGuardado.numOrden)} registrado. ` +
          'El cobro requiere revisión en Caja. ' +
          mensajeError(error),
          'advertencia'
        );

      } else if (solicitudEnviada) {
        setRequiereRevision(true);

        avisar(
          'No se pudo confirmar si el pedido fue registrado. ' +
          'Revisa Pedidos activos y Caja antes de reenviarlo. ' +
          mensajeError(error),
          'advertencia'
        );

      } else {
        avisar(mensajeError(error));
      }

    } finally {
      bloqueoRegistro.current = false;
      setEnviando(false);
    }
  }

  // ==========================================
  // ACTUALIZAR ESTADO DEL PEDIDO
  // ==========================================

  async function avanzarEstado(pedido) {
    if (
      !puedeGestionar ||
      bloqueoAccion.current ||
      bloqueoCargaActivos.current
    ) return;

    const configuracion = ESTADOS[pedido.estado];

    if (!configuracion) return;

    if (!pedido.idCliente || !pedido.idUsuario) {
      avisar('El pedido no contiene los datos necesarios.');
      return;
    }

    bloqueoAccion.current = true;

    setPedidoOcupado(pedido.idPedido);
    setMensaje(null);

    try {
      const respuesta = await actualizarPedido(
        pedido.idPedido,
        {
          idCliente: pedido.idCliente,
          idUsuario: pedido.idUsuario,
          estado: configuracion.siguiente,
          tipoEntrega: pedido.tipoEntrega,
          metodoPago: pedido.metodoPago,
          referencia: pedido.referencia ?? null
        }
      );

      validarRespuesta(respuesta);

      setPedidosActivos(anterior =>
        anterior
          .map(item =>
            item.idPedido === pedido.idPedido
              ? {
                  ...item,
                  estado: configuracion.siguiente
                }
              : item
          )
          .filter(item =>
            Object.prototype.hasOwnProperty.call(
              ESTADOS,
              item.estado
            )
          )
      );

      avisar(
        `${formatoOrden(pedido.numOrden)} actualizado a ` +
        `${configuracion.siguiente}.`,
        'exito'
      );

      notificarActualizacion();

    } catch (error) {
      avisar(
        'No se pudo confirmar el cambio de estado. ' +
        mensajeError(error)
      );

      await cargarPedidosActivos();

    } finally {
      bloqueoAccion.current = false;
      setPedidoOcupado(null);
    }
  }

  // ==========================================
  // COMPROBANTES
  // ==========================================

  async function verComprobante(pedido) {
    if (!puedeRegistrar || bloqueoAccion.current) return;

    bloqueoAccion.current = true;

    setPedidoOcupado(pedido.idPedido);
    setMensaje(null);
    setErrorPdf('');

    try {
      let idVenta = pedido.idVenta || pedido.venta?.idVenta;

      if (!idVenta) {
        const respuesta = await listarVentas();
        const ventas = validarLista(respuesta);

        const venta = ventas.find(item =>
          String(item.idPedido) === String(pedido.idPedido) &&
          normalizar(item.estadoPago) === 'pagado'
        );

        idVenta = venta?.idVenta;
      }

      if (!idVenta) {
        throw new Error(
          'Este pedido todavía no tiene una venta pagada asociada.'
        );
      }

      const respuesta = await obtenerComprobantePorVenta(idVenta);

      const documento = validarRespuesta(respuesta);

      if (!documento?.idComprobante) {
        throw new Error(
          'El comprobante todavía no está disponible.'
        );
      }

      setComprobanteActivo({
        ...documento,
        numOrden: pedido.numOrden
      });

      setModal('comprobante');

    } catch (error) {
      avisar(mensajeError(error));

    } finally {
      bloqueoAccion.current = false;
      setPedidoOcupado(null);
    }
  }

  async function gestionarPdf(descargar = false) {
    if (
      !puedeRegistrar ||
      !comprobanteActivo?.idComprobante ||
      bloqueoPdf.current
    ) return;

    bloqueoPdf.current = true;

    setProcesandoPdf(true);
    setErrorPdf('');

    try {
      await abrirPdfComprobante(
        comprobanteActivo.idComprobante,
        descargar
      );

    } catch (error) {
      setErrorPdf(
        'No se pudo obtener el PDF. ' +
        mensajeError(error)
      );

    } finally {
      bloqueoPdf.current = false;
      setProcesandoPdf(false);
    }
  }

  // ==========================================
  // CAMPOS DEL FORMULARIO
  // ==========================================

  function renderCampo(
    campo,
    etiqueta,
    placeholder,
    opciones = {}
  ) {
    const {
      maxLength = 150,
      numerico = false,
      requerido = false
    } = opciones;

    const error = erroresFormulario[campo];

    return (
      <div className="form-field">
        <label htmlFor={`pedido-${campo}`}>
          {etiqueta}
          {requerido && <span className="campo-requerido"> *</span>}
        </label>

        <input
          id={`pedido-${campo}`}
          type="text"
          value={formulario[campo]}
          placeholder={placeholder}
          maxLength={maxLength}
          required={requerido}
          inputMode={numerico ? 'numeric' : 'text'}
          className={error ? 'campo-error' : ''}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `error-${campo}` : undefined
          }
          onChange={evento => {
            const valor = numerico
              ? evento.target.value
                  .replace(/\D/g, '')
                  .slice(0, maxLength)
              : evento.target.value;

            cambiarCampo(campo, valor);
          }}
        />

        {error && (
          <small
            id={`error-${campo}`}
            className="texto-error"
          >
            {error}
          </small>
        )}
      </div>
    );
  }

  if (!puedeGestionar) {
    return (
      <main className="pedidos-page">
        <div className="pedido-estado-vacio">
          <h2>Acceso no disponible</h2>
          <p>No tienes permisos para gestionar pedidos.</p>
        </div>
      </main>
    );
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <main className="pedidos-page">

      <div inert={modal ? '' : undefined}>

        {/* ENCABEZADO */}

        <header className="pedidos-topbar">
          <div className="topbar-brand">
            <span className="brand-pizza" aria-hidden="true">
              🍕
            </span>

            <div>
              <p className="eyebrow">FOCARELA PIZZERÍA</p>

              <h1>Gestión de pedidos</h1>

              <p className="pedido-descripcion">
                {esCocina
                  ? 'Organiza la preparación de los pedidos.'
                  : 'Registra pedidos y controla su atención.'}
              </p>
            </div>
          </div>

          <div className="topbar-user">
            <div className="user-meta">
              <strong>
                {usuario?.nombre || 'Usuario'}{' '}
                {usuario?.apellido || ''}
              </strong>

              <span>{usuario?.rol}</span>
            </div>

            <div className="user-avatar" aria-hidden="true">
              {(usuario?.nombre || 'U')[0].toUpperCase()}
              {(usuario?.apellido || '').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {/* NAVEGACIÓN */}

        <nav
          className="pedidos-tabs"
          aria-label="Secciones de pedidos"
        >
          {puedeRegistrar && (
            <button
              type="button"
              className={`tab ${vista === 'nuevo' ? 'activo' : ''}`}
              aria-pressed={vista === 'nuevo'}
              disabled={enviando}
              onClick={() => cambiarVista('nuevo')}
            >
              ＋ Nuevo pedido
            </button>
          )}

          <button
            type="button"
            className={`tab ${vista === 'activos' ? 'activo' : ''}`}
            aria-pressed={vista === 'activos'}
            disabled={enviando}
            onClick={() => cambiarVista('activos')}
          >
            Pedidos activos
          </button>
        </nav>

        {/* MENSAJES DEL SISTEMA */}

        {mensaje && (
          <div
            className={`pedido-aviso ${mensaje.tipo}`}
            role={mensaje.tipo === 'error' ? 'alert' : 'status'}
          >
            <span>
              {mensaje.tipo === 'exito' ? '✓ ' : ''}
              {mensaje.texto}
            </span>

            <button
              type="button"
              onClick={() => setMensaje(null)}
              aria-label="Cerrar mensaje"
            >
              ×
            </button>
          </div>
        )}

        {requiereRevision && vista === 'nuevo' && (
          <div className="pedido-aviso advertencia">
            <div>
              <strong>Operación pendiente de revisión</strong>

              <p>
                Verifica el pedido anterior en Caja antes
                de registrar uno nuevo.
              </p>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  limpiarPedido();
                  setRequiereRevision(false);
                  setMensaje(null);
                }}
              >
                Ya revisé. Iniciar otro pedido
              </button>
            </div>
          </div>
        )}

        {/* NUEVO PEDIDO */}

        {vista === 'nuevo' && puedeRegistrar && (
          <>
            {cargando ? (
              <div className="pedido-estado-vacio" role="status">
                <span className="pedido-spinner" />
                <p>Cargando productos y clientes...</p>
              </div>

            ) : errorCarga ? (
              <div className="pedido-estado-vacio">
                <h3>No se pudo cargar la información</h3>

                <p role="alert">{errorCarga}</p>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={cargarDatosIniciales}
                >
                  Volver a intentar
                </button>
              </div>

            ) : (
              <div className="pedidos-grid">

                {/* CATÁLOGO */}

                <section className="menu-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>Menú de productos</h3>

                      <p className="pedido-descripcion">
                        Selecciona los productos del pedido.
                      </p>
                    </div>

                    <span className="badge-count">
                      {productos.length} disponibles
                    </span>
                  </div>

                  <div className="pedido-buscador">
                    <label htmlFor="buscar-producto">
                      Buscar producto
                    </label>

                    <input
                      id="buscar-producto"
                      type="search"
                      value={busqueda}
                      placeholder="Buscar pizza, bebida..."
                      onChange={e => setBusqueda(e.target.value)}
                    />
                  </div>

                  <p className="pedido-resultados" aria-live="polite">
                    {productosVisibles.length} productos encontrados
                  </p>

                  {productosVisibles.length === 0 ? (
                    <div className="pedido-estado-vacio">
                      <span className="estado-icono">⌕</span>

                      <h3>No se encontraron productos</h3>

                      <p>Prueba con otro nombre de producto.</p>

                      {busqueda && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setBusqueda('')}
                        >
                          Limpiar búsqueda
                        </button>
                      )}
                    </div>

                  ) : (
                    <div className="productos-grid">
                      {productosVisibles.map(producto => {
                        const seleccionado = carrito.find(
                          item =>
                            item.idProducto === producto.idProducto
                        );

                        return (
                          <button
                            type="button"
                            key={producto.idProducto}
                            className={
                              `producto-card ${
                                seleccionado ? 'seleccionado' : ''
                              }`
                            }
                            disabled={formularioBloqueado}
                            onClick={() => agregarProducto(producto)}
                            aria-label={
                              `Agregar ${producto.nombre}, ` +
                              soles(producto.precio)
                            }
                          >
                            <span
                              className="producto-icono"
                              aria-hidden="true"
                            >
                              {iconoProducto(producto)}
                            </span>

                            <span className="producto-nombre">
                              {producto.nombre}
                            </span>

                            <strong className="producto-precio">
                              {soles(producto.precio)}
                            </strong>

                            <span className="producto-agregar">
                              {seleccionado
                                ? `${seleccionado.cantidad} agregado(s) · +`
                                : '+ Agregar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* CARRITO */}

                <aside className="carrito-card">
                  <div className="card-header-flex">
                    <h3>Detalle del pedido</h3>

                    <span
                      className="badge-count"
                      aria-live="polite"
                    >
                      {cantidadProductos} productos
                    </span>
                  </div>

                  {carrito.length === 0 ? (
                    <div
                      className="carrito-vacio"
                      id="pedido-carrito"
                      tabIndex={-1}
                    >
                      <span aria-hidden="true">🛒</span>

                      <strong>Tu pedido está vacío</strong>

                      <p>
                        Agrega productos del menú para comenzar.
                      </p>
                    </div>

                  ) : (
                    <div className="carrito-lista">
                      {carrito.map(producto => (
                        <div
                          className="carrito-item"
                          key={producto.idProducto}
                        >
                          <div className="carrito-item-info">
                            <strong>{producto.nombre}</strong>

                            <small>
                              {soles(producto.precio)} c/u
                            </small>
                          </div>

                          <div className="carrito-item-controls">
                            <div className="qty-stepper">
                              <button
                                type="button"
                                className="qty-btn"
                                disabled={
                                  formularioBloqueado ||
                                  producto.cantidad <= 1
                                }
                                onClick={() =>
                                  cambiarCantidad(
                                    producto.idProducto,
                                    -1
                                  )
                                }
                                aria-label={
                                  `Disminuir ${producto.nombre}`
                                }
                              >
                                −
                              </button>

                              <span>{producto.cantidad}</span>

                              <button
                                type="button"
                                className="qty-btn"
                                disabled={formularioBloqueado}
                                onClick={() =>
                                  cambiarCantidad(
                                    producto.idProducto,
                                    1
                                  )
                                }
                                aria-label={
                                  `Aumentar ${producto.nombre}`
                                }
                              >
                                +
                              </button>
                            </div>

                            <strong className="item-subtotal">
                              {soles(
                                producto.precio * producto.cantidad
                              )}
                            </strong>

                            <button
                              type="button"
                              className="quitar-btn"
                              disabled={formularioBloqueado}
                              onClick={() =>
                                quitarProducto(producto.idProducto)
                              }
                              aria-label={`Quitar ${producto.nombre}`}
                              title="Quitar producto"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {erroresFormulario.carrito && (
                    <p className="texto-error" role="alert">
                      {erroresFormulario.carrito}
                    </p>
                  )}

                  <div
                    className="carrito-total-box"
                    aria-live="polite"
                  >
                    <span>Total a pagar</span>

                    <strong className="carrito-total">
                      {soles(total)}
                    </strong>
                  </div>

                  {/* FORMULARIO */}

                  <form
                    noValidate
                    onSubmit={evento => {
                      evento.preventDefault();
                      solicitarConfirmacion();
                    }}
                  >
                    <fieldset
                      className="pedido-fieldset"
                      disabled={formularioBloqueado}
                    >
                      <legend>Información del pedido</legend>

                      <div className="form-row">
                        <div className="form-field">
                          <label htmlFor="pedido-idCliente">
                            Cliente
                            <span className="campo-requerido"> *</span>
                          </label>

                          <select
                            id="pedido-idCliente"
                            value={formulario.idCliente}
                            onChange={e =>
                              cambiarCampo('idCliente', e.target.value)
                            }
                            required
                            aria-invalid={
                              Boolean(erroresFormulario.idCliente)
                            }
                            aria-describedby={
                              erroresFormulario.idCliente
                                ? 'error-idCliente'
                                : undefined
                            }
                            className={
                              erroresFormulario.idCliente
                                ? 'campo-error'
                                : ''
                            }
                          >
                            <option value="">
                              Selecciona un cliente
                            </option>

                            <option value="__nuevo__">
                              + Nuevo cliente
                            </option>

                            {clientes.map(cliente => (
                              <option
                                key={cliente.idCliente}
                                value={cliente.idCliente}
                              >
                                {cliente.nombre}
                              </option>
                            ))}
                          </select>

                          {erroresFormulario.idCliente && (
                            <small
                              id="error-idCliente"
                              className="texto-error"
                            >
                              {erroresFormulario.idCliente}
                            </small>
                          )}
                        </div>

                        <div className="form-field">
                          <label htmlFor="pedido-tipo">
                            Tipo de atención
                          </label>

                          <select
                            id="pedido-tipo"
                            value={formulario.tipo}
                            onChange={e =>
                              cambiarCampo('tipo', e.target.value)
                            }
                          >
                            <option>Salón</option>
                            <option>Para llevar</option>
                            <option>Delivery</option>
                          </select>
                        </div>
                      </div>

                      {clienteNuevo && (
                        <div className="pedido-cliente-nuevo">
                          <h4>Registrar nuevo cliente</h4>

                          {renderCampo(
                            'nombreClienteNuevo',
                            'Nombre completo',
                            'Nombre del cliente',
                            {
                              maxLength: 100,
                              requerido: true
                            }
                          )}

                          {renderCampo(
                            'telefonoClienteNuevo',
                            'Teléfono',
                            '999888777',
                            {
                              maxLength: 9,
                              numerico: true,
                              requerido: true
                            }
                          )}
                        </div>
                      )}

                      {renderCampo(
                        'referencia',
                        'Referencia del pedido',
                        formulario.tipo === 'Salón'
                          ? 'Ej. Mesa 04'
                          : formulario.tipo === 'Delivery'
                            ? 'Ej. Av. Lima 123, puerta azul'
                            : 'Ej. Retiro en local',
                        {
                          maxLength: 200,
                          requerido: formulario.tipo === 'Delivery'
                        }
                      )}

                      <p className="pedido-ayuda">
                        {formulario.tipo === 'Salón'
                          ? 'Indica la mesa o ubicación del cliente.'
                          : formulario.tipo === 'Delivery'
                            ? 'Indica la dirección de entrega.'
                            : 'Agrega información para identificar el retiro.'}
                      </p>

                      <div className="form-row">
                        <div className="form-field">
                          <label htmlFor="pedido-metodoPago">
                            Método de pago
                          </label>

                          <select
                            id="pedido-metodoPago"
                            value={formulario.metodoPago}
                            onChange={e =>
                              cambiarCampo(
                                'metodoPago',
                                e.target.value
                              )
                            }
                          >
                            <option>Efectivo</option>
                            <option>Tarjeta</option>
                            <option>Yape/Plin</option>
                          </select>
                        </div>

                        <div className="form-field">
                          <label htmlFor="pedido-comprobante">
                            Comprobante
                          </label>

                          <select
                            id="pedido-comprobante"
                            value={formulario.comprobante}
                            onChange={e =>
                              cambiarCampo(
                                'comprobante',
                                e.target.value
                              )
                            }
                          >
                            <option>Boleta</option>
                            <option>Ticket</option>
                            <option>Factura</option>
                          </select>
                        </div>
                      </div>

                      {formulario.comprobante === 'Ticket' &&
                        renderCampo(
                          'dniCliente',
                          'DNI del cliente',
                          '8 dígitos',
                          {
                            maxLength: 8,
                            numerico: true,
                            requerido: true
                          }
                        )
                      }

                      {formulario.comprobante === 'Factura' && (
                        <>
                          {renderCampo(
                            'rucCliente',
                            'RUC',
                            '11 dígitos',
                            {
                              maxLength: 11,
                              numerico: true,
                              requerido: true
                            }
                          )}

                          {renderCampo(
                            'razonSocialCliente',
                            'Razón social',
                            'Empresa S.A.C.',
                            {
                              maxLength: 150,
                              requerido: true
                            }
                          )}
                        </>
                      )}

                      <p className="pedido-ayuda">
                        Los campos marcados con * son obligatorios.
                      </p>

                      <div className="pedido-form-acciones">
                        <button
                          type="button"
                          className="btn-preview-ticket"
                          disabled={!carrito.length}
                          onClick={() => setModal('vista-previa')}
                        >
                          Vista previa del pedido
                        </button>

                        <button
                          type="submit"
                          className="registrar-btn"
                          disabled={!carrito.length || enviando}
                        >
                          {enviando
                            ? 'Registrando pedido...'
                            : 'Confirmar pedido'}
                        </button>
                      </div>
                    </fieldset>
                  </form>

                  <p className="registrar-nota">
                    Confirma el pedido únicamente después de
                    recibir el pago del cliente.
                  </p>
                </aside>
              </div>
            )}
          </>
        )}

        {/* PEDIDOS ACTIVOS */}

        {vista === 'activos' && (
          <section
            className="menu-card"
            aria-busy={cargandoActivos}
          >
            <div className="card-header-flex">
              <div>
                <h3>Pedidos en curso</h3>

                <p className="pedido-descripcion">
                  Controla la preparación y entrega de los pedidos.
                </p>
              </div>

              <button
                type="button"
                className="btn-refresh"
                disabled={
                  cargandoActivos ||
                  pedidoOcupado !== null
                }
                onClick={cargarPedidosActivos}
              >
                {cargandoActivos
                  ? 'Actualizando...'
                  : '↻ Actualizar lista'}
              </button>
            </div>

            <div className="pedido-resumen-estados">
              {Object.keys(ESTADOS).map(estado => (
                <button
                  type="button"
                  key={estado}
                  className={
                    `pedido-resumen ${
                      filtroEstado === estado ? 'activo' : ''
                    }`
                  }
                  aria-pressed={filtroEstado === estado}
                  onClick={() =>
                    setFiltroEstado(
                      filtroEstado === estado ? 'todos' : estado
                    )
                  }
                >
                  <span>{estado}</span>

                  <strong>
                    {
                      pedidosActivos.filter(
                        pedido => pedido.estado === estado
                      ).length
                    }
                  </strong>
                </button>
              ))}
            </div>

            <div className="pedido-filtros">
              <div className="form-field">
                <label htmlFor="buscar-pedido">
                  Buscar pedido
                </label>

                <input
                  id="buscar-pedido"
                  type="search"
                  placeholder="PED-001, cliente o referencia..."
                  value={busquedaPedido}
                  onChange={e => setBusquedaPedido(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="filtro-estado">Estado</label>

                <select
                  id="filtro-estado"
                  value={filtroEstado}
                  onChange={e => setFiltroEstado(e.target.value)}
                >
                  <option value="todos">Todos los estados</option>
                  <option>Pendiente</option>
                  <option>En cocina</option>
                  <option>Listo</option>
                </select>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setBusquedaPedido('');
                  setFiltroEstado('todos');
                }}
              >
                Limpiar filtros
              </button>
            </div>

            {errorActivos && (
              <div className="pedido-aviso error" role="alert">
                No se pudo actualizar la lista. Los datos
                mostrados podrían estar desactualizados.
                {' '}{errorActivos}
              </div>
            )}

            {cargandoActivos && !pedidosActivos.length ? (
              <div className="pedido-estado-vacio" role="status">
                <span className="pedido-spinner" />
                <p>Cargando pedidos...</p>
              </div>

            ) : pedidosVisibles.length === 0 ? (
              <div className="pedido-estado-vacio">
                <span className="estado-icono" aria-hidden="true">
                  📋
                </span>

                <h3>No hay pedidos para mostrar</h3>

                <p>
                  {errorActivos
                    ? 'Intenta actualizar la lista nuevamente.'
                    : busquedaPedido || filtroEstado !== 'todos'
                      ? 'No hay coincidencias con los filtros.'
                      : 'Los nuevos pedidos aparecerán aquí.'}
                </p>
              </div>

            ) : (
              <div
                className="table-scroll"
                role="region"
                aria-label="Tabla de pedidos activos"
                tabIndex={0}
              >
                <table className="pedidos-table">
                  <thead>
                    <tr>
                      <th scope="col">PEDIDO</th>
                      <th scope="col">CLIENTE / REFERENCIA</th>
                      <th scope="col">ESTADO</th>
                      <th scope="col">PRODUCTOS</th>
                      <th scope="col">TOTAL</th>
                      <th scope="col">ACCIONES</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pedidosVisibles.map(pedido => (
                      <tr key={pedido.idPedido}>
                        <td>
                          <strong className="pedido-id">
                            {formatoOrden(pedido.numOrden)}
                          </strong>

                          <div className="info-extra">
                            {formatoFecha(pedido.fecha)}
                          </div>
                        </td>

                        <td>
                          <strong>{nombreCliente(pedido)}</strong>

                          <div className="info-extra">
                            {pedido.tipoEntrega || 'Sin especificar'}
                          </div>

                          <div className="pedido-referencia">
                            {pedido.referencia || 'Sin referencia'}
                          </div>
                        </td>

                        <td>
                          <span
                            className={
                              `estado-pill estado-${
                                normalizar(pedido.estado)
                                  .replace(/\s+/g, '-')
                              }`
                            }
                          >
                            <span className="dot" aria-hidden="true" />

                            {pedido.estado}
                          </span>
                        </td>

                        <td>
                          <div className="pedido-detalles">
                            {(pedido.detalles || []).map(
                              (detalle, indice) => (
                                <div
                                  key={
                                    detalle.idDetalle ||
                                    `${pedido.idPedido}-${indice}`
                                  }
                                >
                                  <strong>
                                    {detalle.cantidad} ×
                                  </strong>{' '}

                                  {
                                    detalle.productoNombre ||
                                    detalle.nombreProducto ||
                                    detalle.nombre ||
                                    'Producto'
                                  }
                                </div>
                              )
                            )}
                          </div>
                        </td>

                        <td>
                          <strong className="pedido-total-tabla">
                            {soles(pedido.total)}
                          </strong>
                        </td>

                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="btn-action accion-btn"
                              disabled={
                                pedidoOcupado !== null ||
                                cargandoActivos ||
                                Boolean(errorActivos) ||
                                !pedido.idCliente ||
                                !pedido.idUsuario
                              }
                              onClick={() => avanzarEstado(pedido)}
                            >
                              {pedidoOcupado === pedido.idPedido
                                ? 'Procesando...'
                                : ESTADOS[pedido.estado]?.accion}
                            </button>

                            {puedeRegistrar && (
                              <button
                                type="button"
                                className="btn-action btn-ticket"
                                disabled={pedidoOcupado !== null}
                                onClick={() => verComprobante(pedido)}
                              >
                                Ver comprobante
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <footer className="pedido-tabla-footer">
              <span>
                Mostrando {pedidosVisibles.length} de{' '}
                {pedidosActivos.length} pedidos activos.
              </span>

              <span>
                Actualización automática cada 30 segundos.
              </span>
            </footer>
          </section>
        )}
      </div>

      {/* MODAL DE CONFIRMACIÓN */}

      {modal === 'confirmacion' && (
        <Modal
          titulo="Confirmar pedido"
          cerrar={cerrarModal}
          ocupado={enviando}
        >
          <p className="pedido-modal-descripcion">
            Revisa los datos antes de registrar el pedido y el pago.
          </p>

          <div className="pedido-resumen-modal">
            <div>
              <span>Cliente</span>
              <strong>{nombreClienteActual}</strong>
            </div>

            <div>
              <span>Productos</span>
              <strong>{cantidadProductos}</strong>
            </div>

            <div>
              <span>Tipo de atención</span>
              <strong>{formulario.tipo}</strong>
            </div>

            <div>
              <span>Referencia</span>
              <strong>
                {formulario.referencia || 'Sin referencia'}
              </strong>
            </div>

            <div>
              <span>Método de pago</span>
              <strong>{formulario.metodoPago}</strong>
            </div>

            <div>
              <span>Comprobante</span>
              <strong>{formulario.comprobante}</strong>
            </div>
          </div>

          <div className="pedido-modal-total">
            <span>Total a pagar</span>
            <strong>{soles(total)}</strong>
          </div>

          <p className="pedido-ayuda">
            Al confirmar, estás indicando que recibiste el pago.
          </p>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Volver a editar
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={enviando}
              onClick={registrarPedido}
            >
              Confirmar pago y pedido
            </button>
          </div>
        </Modal>
      )}

      {/* MODAL DE VISTA PREVIA */}

      {modal === 'vista-previa' && (
        <Modal
          titulo="Vista previa del pedido"
          cerrar={cerrarModal}
        >
          <p className="pedido-modal-descripcion">
            Documento informativo. Todavía no es un comprobante emitido.
          </p>

          <div className="pedido-resumen-modal">
            <div>
              <span>Cliente</span>
              <strong>{nombreClienteActual}</strong>
            </div>

            <div>
              <span>Tipo de atención</span>
              <strong>{formulario.tipo}</strong>
            </div>

            <div>
              <span>Referencia</span>
              <strong>
                {formulario.referencia || 'Sin referencia'}
              </strong>
            </div>
          </div>

          <div className="pedido-preview-scroll">
            <table className="receipt-table">
              <thead>
                <tr>
                  <th scope="col">CANT.</th>
                  <th scope="col">PRODUCTO</th>
                  <th scope="col">IMPORTE</th>
                </tr>
              </thead>

              <tbody>
                {carrito.map(producto => (
                  <tr key={producto.idProducto}>
                    <td>{producto.cantidad}</td>
                    <td>{producto.nombre}</td>
                    <td>
                      {soles(
                        producto.precio * producto.cantidad
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pedido-modal-total">
            <span>Total estimado</span>
            <strong>{soles(total)}</strong>
          </div>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Continuar editando
            </button>
          </div>
        </Modal>
      )}

      {/* MODAL DE REGISTRO EXITOSO */}

      {modal === 'exito' && pedidoRegistrado && (
        <Modal
          titulo="Registro exitoso"
          cerrar={cerrarModal}
        >
          <div className="pedido-exito">
            <div className="pedido-exito-icono" aria-hidden="true">
              ✓
            </div>

            <h2>¡Pedido registrado!</h2>

            <strong className="pedido-exito-numero">
              {formatoOrden(pedidoRegistrado.numOrden)}
            </strong>

            <p>
              El pedido y el pago se registraron correctamente.
            </p>

            <strong className="pedido-exito-total">
              {soles(pedidoRegistrado.total)}
            </strong>

            <p className="pedido-ayuda">
              {comprobanteActivo
                ? 'El pedido está disponible para su preparación.'
                : 'Consulta el comprobante posteriormente desde Caja.'}
            </p>
          </div>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Aceptar
            </button>

            {comprobanteActivo && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setModal('comprobante')}
              >
                Ver comprobante
              </button>
            )}
          </div>
        </Modal>
      )}

      {/* MODAL DEL COMPROBANTE */}

      {modal === 'comprobante' && comprobanteActivo && (
        <Modal
          titulo="Comprobante de venta"
          cerrar={cerrarModal}
          ocupado={procesandoPdf}
        >
          <div className="pedido-comprobante-header">
            <span>FOCARELA PIZZERÍA</span>

            <h2>
              {formatoOrden(comprobanteActivo.numOrden)}
            </h2>

            <strong>
              {comprobanteActivo.tipoComprobante || 'Comprobante'}
            </strong>

            <small>
              {comprobanteActivo.numeroComprobante ||
                'Número no disponible'}
            </small>
          </div>

          <div className="pedido-resumen-modal">
            {comprobanteActivo.fechaEmision && (
              <div>
                <span>Fecha de emisión</span>

                <strong>
                  {formatoFecha(comprobanteActivo.fechaEmision)}
                </strong>
              </div>
            )}

            {comprobanteActivo.nombreCliente && (
              <div>
                <span>Cliente</span>

                <strong>
                  {comprobanteActivo.nombreCliente}
                </strong>
              </div>
            )}

            {comprobanteActivo.metodoPago && (
              <div>
                <span>Método de pago</span>

                <strong>
                  {comprobanteActivo.metodoPago}
                </strong>
              </div>
            )}
          </div>

          {comprobanteActivo.total != null && (
            <div className="pedido-modal-total">
              <span>Total pagado</span>

              <strong>
                {soles(comprobanteActivo.total)}
              </strong>
            </div>
          )}

          <p className="pedido-ayuda">
            El PDF contiene los datos del comprobante
            generado por el servidor.
          </p>

          {errorPdf && (
            <div className="pedido-aviso error" role="alert">
              {errorPdf}
            </div>
          )}

          {procesandoPdf && (
            <div className="pedido-procesando" role="status">
              <span className="pedido-spinner" />
              Obteniendo documento PDF...
            </div>
          )}

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              disabled={procesandoPdf}
              onClick={cerrarModal}
            >
              Cerrar
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={procesandoPdf}
              onClick={() => gestionarPdf(false)}
            >
              Ver PDF
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={procesandoPdf}
              onClick={() => gestionarPdf(true)}
            >
              Descargar PDF
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default Pedidos;
````

## `front-jose/src/pages/Usuarios/Usuarios.js`

``javascript
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import './Usuarios.css';

import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario
} from '../../api/usuario/apiusuario';

import { useAuth } from '../../context/AuthContext';
import {
  ROLE_NAMES,
  normalizeRole
} from '../../config/navigation';
import { normalizeText } from '../../utils/format';

const FORMULARIO_INICIAL = {
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  rol: 'CAJERO',
  estado: true
};

const DESCRIPCION_ROLES = {
  ADMIN: 'Acceso a la administración del sistema.',
  CAJERO: 'Acceso a pedidos, caja y comprobantes.',
  COCINA: 'Acceso a la consulta y gestión de pedidos.'
};

const estaActivo = estado =>
  estado === true ||
  estado === 1 ||
  ['true', '1', 'activo'].includes(
    normalizeText(estado)
  );

const mismoId = (a, b) =>
  a != null &&
  b != null &&
  String(a) === String(b);

function validarRespuesta(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizeText(datos?.type) === 'error' ||
    datos?.success === false
  ) {
    throw new Error(
      Array.isArray(datos.listMessage)
        ? datos.listMessage.join(' ')
        : datos.message || 'La operación no fue aceptada.'
    );
  }

  return datos;
}

function mensajeError(error) {
  const estado = error?.response?.status;

  if (estado === 401) {
    return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  }

  if (estado === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (estado === 409) {
    return 'El correo ya existe o el usuario está relacionado con otros registros.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  const datos = error?.response?.data;

  if (Array.isArray(datos?.listMessage)) {
    return datos.listMessage.join(' ');
  }

  return (
    datos?.message ||
    error?.message ||
    'Ocurrió un error. Intenta nuevamente.'
  );
}

function convertirUsuario(usuario) {
  if (usuario.idUsuario == null) {
    throw new Error(
      'El servidor devolvió un usuario sin identificador.'
    );
  }

  // No conservar contraseñas en el listado.
  return {
    idUsuario: usuario.idUsuario,
    nombre: usuario.nombre || '',
    apellido: usuario.apellido || '',
    correo: usuario.correo || '',
    rol: normalizeRole(usuario.rol),
    estado: estaActivo(usuario.estado)
  };
}

async function obtenerUsuarios() {
  const datos = validarRespuesta(
    await listarUsuarios()
  );

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió información inválida.'
    );
  }

  return datos
    .map(convertirUsuario)
    .sort((a, b) =>
      `${a.nombre} ${a.apellido}`.localeCompare(
        `${b.nombre} ${b.apellido}`,
        'es'
      )
    );
}

// COMPONENTE PRINCIPAL

function Usuarios() {
  const { usuario: actual } = useAuth();

  const esAdmin =
    normalizeRole(actual?.rol) === 'ADMIN';

  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [form, setForm] = useState({
    ...FORMULARIO_INICIAL
  });

  const [dialogo, setDialogo] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorFormulario, setErrorFormulario] =
    useState('');

  const [aviso, setAviso] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');

  const [filtroEstado, setFiltroEstado] =
    useState('todos');

  const [pagina, setPagina] = useState(1);

  const bloqueoCarga = useRef(false);
  const bloqueoOperacion = useRef(false);
  const modalRef = useRef(null);

  const POR_PAGINA = 8;

  const ocupado = cargando || guardando;

  const datosDisponibles =
    ultimaActualizacion !== null;

  // CONSULTAR USUARIOS

  const cargar = useCallback(async () => {
    if (!esAdmin || bloqueoCarga.current) return;

    bloqueoCarga.current = true;

    setCargando(true);
    setErrorCarga('');

    try {
      const datos = await obtenerUsuarios();

      setUsuarios(datos);
      setUltimaActualizacion(new Date());

    } catch (error) {
      setErrorCarga(mensajeError(error));

    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }
  }, [esAdmin]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // INDICADORES

  const activos = usuarios.filter(
    usuario => usuario.estado
  ).length;

  const inactivos = usuarios.filter(
    usuario => !usuario.estado
  ).length;

  const administradores = usuarios.filter(
    usuario =>
      usuario.rol === 'ADMIN' &&
      usuario.estado
  ).length;

  // PROTECCIÓN DE CUENTAS

  const esCuentaActual = usuario =>
    mismoId(
      usuario?.idUsuario,
      actual?.idUsuario
    );

  const esUltimoAdministrador = (
    usuario,
    lista = usuarios
  ) =>
    usuario?.rol === 'ADMIN' &&
    usuario.estado &&
    lista.filter(
      item =>
        item.rol === 'ADMIN' &&
        item.estado
    ).length <= 1;

  function motivoRestriccion(usuario) {
    if (!actual?.idUsuario) {
      return 'No se pudo identificar la sesión actual.';
    }

    if (esCuentaActual(usuario)) {
      return 'No puedes desactivar ni eliminar tu propia cuenta.';
    }

    if (esUltimoAdministrador(usuario)) {
      return 'Debe permanecer al menos un administrador activo.';
    }

    return '';
  }

  // BÚSQUEDA Y FILTROS

  const usuariosFiltrados = usuarios.filter(usuario => {
    const coincideBusqueda = [
      usuario.nombre,
      usuario.apellido,
      `${usuario.nombre} ${usuario.apellido}`,
      usuario.correo
    ].some(valor =>
      normalizeText(valor).includes(
        normalizeText(busqueda)
      )
    );

    const coincideRol =
      filtroRol === 'todos' ||
      usuario.rol === filtroRol;

    const coincideEstado =
      filtroEstado === 'todos' ||
      (
        filtroEstado === 'activo'
          ? usuario.estado
          : !usuario.estado
      );

    return (
      coincideBusqueda &&
      coincideRol &&
      coincideEstado
    );
  });

  const totalPaginas = Math.max(
    1,
    Math.ceil(
      usuariosFiltrados.length / POR_PAGINA
    )
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio =
    (paginaActual - 1) * POR_PAGINA;

  const usuariosVisibles =
    usuariosFiltrados.slice(
      inicio,
      inicio + POR_PAGINA
    );

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroRol('todos');
    setFiltroEstado('todos');
    setPagina(1);
  };

  // CONTROL DE FORMULARIOS

  const cambiarCampo = (campo, valor) => {
    setForm(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErrorFormulario('');
  };

  const abrirNuevo = () => {
    if (ocupado || errorCarga) return;

    setSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });
    setMostrarPassword(false);
    setErrorFormulario('');
    setAviso('');
    setDialogo('nuevo');
  };

  const abrirEdicion = usuario => {
    if (ocupado || errorCarga) return;

    setSeleccionado(usuario);

    setForm({
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      password: '',
      rol: usuario.rol,
      estado: usuario.estado
    });

    setMostrarPassword(false);
    setErrorFormulario('');
    setAviso('');
    setDialogo('editar');
  };

  const abrirConfirmacion = (usuario, accion) => {
    if (ocupado || errorCarga) return;

    setSeleccionado(usuario);
    setErrorFormulario('');
    setAviso('');
    setDialogo(accion);
  };

  const limpiarDialogo = () => {
    setDialogo('');
    setSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });
    setMostrarPassword(false);
    setErrorFormulario('');
  };

  const cerrarDialogo = () => {
    if (bloqueoOperacion.current) return;

    limpiarDialogo();
  };

  // MODAL ACCESIBLE

  useEffect(() => {
    if (!dialogo) return;

    const modal = modalRef.current;
    const elementoAnterior = document.activeElement;

    if (!modal) return;

    modal.showModal();

    const campoInicial = modal.querySelector(
      '[data-foco-inicial]'
    );

    campoInicial?.focus();

    return () => {
      if (modal.open) {
        modal.close();
      }

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, [dialogo]);

  // VALIDAR FORMULARIO

  function validarFormulario(lista) {
    if (!form.nombre.trim()) {
      return 'Ingresa el nombre del usuario.';
    }

    if (!form.apellido.trim()) {
      return 'Ingresa el apellido del usuario.';
    }

    const correo =
      form.correo.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return 'Ingresa un correo electrónico válido.';
    }

    const correoDuplicado = lista.some(usuario =>
      usuario.correo.trim().toLowerCase() === correo &&
      !mismoId(
        usuario.idUsuario,
        seleccionado?.idUsuario
      )
    );

    if (correoDuplicado) {
      return 'Ya existe un usuario registrado con ese correo.';
    }

    if (!Object.prototype.hasOwnProperty.call(
      ROLE_NAMES,
      form.rol
    )) {
      return 'Selecciona un rol válido.';
    }

    if (
      dialogo === 'nuevo' ||
      form.password !== ''
    ) {
      if (form.password.length < 8) {
        return 'La contraseña debe tener al menos 8 caracteres.';
      }

      if (form.password.length > 128) {
        return 'La contraseña no debe superar los 128 caracteres.';
      }

      if (!form.password.trim()) {
        return 'La contraseña no puede contener únicamente espacios.';
      }
    }

    if (dialogo === 'editar') {
      const usuario = lista.find(item =>
        mismoId(
          item.idUsuario,
          seleccionado.idUsuario
        )
      );

      if (!usuario) {
        return 'El usuario ya no existe. Actualiza el listado.';
      }

      const pierdePermisos =
        form.rol !== 'ADMIN' ||
        !form.estado;

      if (
        esCuentaActual(usuario) &&
        pierdePermisos
      ) {
        return 'No puedes quitarte los permisos de administrador ni desactivar tu cuenta.';
      }

      if (
        esUltimoAdministrador(usuario, lista) &&
        pierdePermisos
      ) {
        return 'Debe permanecer al menos un administrador activo.';
      }
    }

    return '';
  }

  function verificarCambios(usuario) {
    if (!usuario) {
      throw new Error(
        'El usuario ya no existe. Actualiza el listado.'
      );
    }

    const campos = [
      'nombre',
      'apellido',
      'correo',
      'rol',
      'estado'
    ];

    const modificado = campos.some(
      campo =>
        usuario[campo] !== seleccionado[campo]
    );

    if (modificado) {
      throw new Error(
        'La cuenta fue modificada por otra operación. Cancela, actualiza los datos y vuelve a intentarlo.'
      );
    }
  }

  // CREAR O ACTUALIZAR USUARIO

  async function guardar(evento) {
    evento.preventDefault();

    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga ||
      !esAdmin ||
      !actual?.idUsuario
    ) {
      return;
    }

    setErrorFormulario('');

    const errorLocal = validarFormulario(usuarios);

    if (errorLocal) {
      setErrorFormulario(errorLocal);
      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);

    try {
      // Comprobar información reciente antes de modificar.

      const listaActual = await obtenerUsuarios();

      if (dialogo === 'editar') {
        verificarCambios(
          listaActual.find(usuario =>
            mismoId(
              usuario.idUsuario,
              seleccionado.idUsuario
            )
          )
        );
      }

      const errorValidacion =
        validarFormulario(listaActual);

      if (errorValidacion) {
        throw new Error(errorValidacion);
      }

      const payload = {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        correo: form.correo.trim().toLowerCase(),

        password:
          dialogo === 'editar' && !form.password
            ? null
            : form.password,

        rol: form.rol,
        estado: form.estado
      };

      const esEdicion = dialogo === 'editar';

      const respuesta = esEdicion
        ? await actualizarUsuario(
            seleccionado.idUsuario,
            payload
          )
        : await crearUsuario(payload);

      const resultado =
        validarRespuesta(respuesta);

      if (resultado?.idUsuario == null) {
        throw new Error(
          'El servidor no confirmó el cambio. Actualiza el listado antes de repetir la operación.'
        );
      }

      limpiarDialogo();
      limpiarFiltros();

      setAviso(
        esEdicion
          ? 'Usuario actualizado correctamente.'
          : 'Usuario registrado correctamente.'
      );

      await cargar();

    } catch (error) {
      setErrorFormulario(
        mensajeError(error)
      );

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // ACTIVAR, DESACTIVAR O ELIMINAR

  async function confirmarOperacion() {
    if (
      !seleccionado ||
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga ||
      !esAdmin ||
      !actual?.idUsuario
    ) {
      return;
    }

    bloqueoOperacion.current = true;

    setGuardando(true);
    setErrorFormulario('');

    try {
      const listaActual = await obtenerUsuarios();

      const usuario = listaActual.find(item =>
        mismoId(
          item.idUsuario,
          seleccionado.idUsuario
        )
      );

      verificarCambios(usuario);

      const esEliminar = dialogo === 'eliminar';

      const esDesactivar =
        dialogo === 'desactivar';

      if (esEliminar || esDesactivar) {
        if (esCuentaActual(usuario)) {
          throw new Error(
            'No puedes desactivar ni eliminar tu propia cuenta.'
          );
        }

        if (
          esUltimoAdministrador(
            usuario,
            listaActual
          )
        ) {
          throw new Error(
            'No puedes dejar el sistema sin administradores activos.'
          );
        }
      }

      if (esEliminar) {
        validarRespuesta(
          await eliminarUsuario(usuario.idUsuario)
        );

        setAviso(
          'Usuario eliminado correctamente.'
        );

      } else {
        const respuesta =
          await actualizarUsuario(
            usuario.idUsuario,
            {
              nombre: usuario.nombre,
              apellido: usuario.apellido,
              correo: usuario.correo,
              password: null,
              rol: usuario.rol,
              estado: !esDesactivar
            }
          );

        const resultado =
          validarRespuesta(respuesta);

        if (resultado?.idUsuario == null) {
          throw new Error(
            'No se pudo confirmar el cambio de estado. Actualiza el listado.'
          );
        }

        setAviso(
          esDesactivar
            ? 'La cuenta fue desactivada correctamente.'
            : 'La cuenta fue activada correctamente.'
        );
      }

      limpiarDialogo();

      await cargar();

    } catch (error) {
      setErrorFormulario(
        mensajeError(error)
      );

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // CONFIGURACIÓN DE MODALES

  const esFormulario =
    dialogo === 'nuevo' ||
    dialogo === 'editar';

  const tituloDialogo = {
    nuevo: 'Nuevo usuario',
    editar: 'Editar usuario',
    activar: 'Activar cuenta',
    desactivar: 'Desactivar cuenta',
    eliminar: 'Eliminar usuario'
  }[dialogo];

  const protegerRol =
    dialogo === 'editar' &&
    (
      esCuentaActual(seleccionado) ||
      esUltimoAdministrador(seleccionado)
    );

  const operacionesBloqueadas =
    ocupado ||
    Boolean(errorCarga) ||
    !actual?.idUsuario;

  const indicadores = [
    {
      titulo: 'Usuarios registrados',
      valor: usuarios.length,
      icono: '♙',
      clase: ''
    },
    {
      titulo: 'Cuentas activas',
      valor: activos,
      icono: '✓',
      clase: 'verde'
    },
    {
      titulo: 'Cuentas inactivas',
      valor: inactivos,
      icono: '−',
      clase: 'gris'
    },
    {
      titulo: 'Administradores activos',
      valor: administradores,
      icono: '★',
      clase: 'naranja'
    }
  ];

  // CONTROL DE ACCESO

  if (!esAdmin) {
    return (
      <main className="usuarios-page">
        <section className="usuarios-card usuarios-empty">
          <h1>Acceso no disponible</h1>

          <p>
            Solo los administradores pueden gestionar
            las cuentas de usuario.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="usuarios-page">

      {/* ENCABEZADO */}

      <header className="usuarios-heading">
        <div>
          <p className="usuarios-eyebrow">
            ADMINISTRACIÓN
          </p>

          <h1>Usuarios y permisos</h1>

          <p>
            Administra las cuentas y los permisos
            de acceso a FOCARELA.
          </p>
        </div>

        <div className="usuarios-heading-actions">

          <button
            type="button"
            className="btn-secondary"
            onClick={cargar}
            disabled={ocupado}
          >
            <span aria-hidden="true">↻</span>

            {cargando
              ? 'Actualizando...'
              : 'Actualizar'}
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={abrirNuevo}
            disabled={operacionesBloqueadas}
          >
            <span aria-hidden="true">＋</span>
            Nuevo usuario
          </button>

        </div>
      </header>

      {/* MENSAJES */}

      {errorCarga && (
        <div className="form-alert" role="alert">
          <div>
            <strong>
              No se pudo actualizar el listado
            </strong>

            <p>{errorCarga}</p>

            {datosDisponibles && (
              <p>
                Se conservan los últimos datos disponibles.
                Las operaciones están deshabilitadas.
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={cargar}
            disabled={ocupado}
          >
            Reintentar
          </button>
        </div>
      )}

      {aviso && (
        <div className="form-success" role="status">
          <div>
            <strong>Operación completada</strong>
            <p>{aviso}</p>
          </div>

          <button
            type="button"
            className="usuarios-alert-close"
            onClick={() => setAviso('')}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="usuarios-stats"
        aria-label="Resumen de usuarios"
        aria-busy={cargando}
      >
        {indicadores.map(indicador => (
          <article
            className="usuarios-stat"
            key={indicador.titulo}
          >
            <span
              className={`usuarios-stat-icon ${indicador.clase}`}
              aria-hidden="true"
            >
              {indicador.icono}
            </span>

            <div>
              <span className="usuarios-stat-label">
                {indicador.titulo}
              </span>

              <strong
                className={`usuarios-stat-value ${indicador.clase}`}
              >
                {datosDisponibles
                  ? indicador.valor
                  : '—'}
              </strong>
            </div>
          </article>
        ))}
      </section>

      {/* LISTADO DE USUARIOS */}

      <section className="usuarios-card">

        <header className="usuarios-card-heading">
          <div>
            <h2>Listado de usuarios</h2>

            <p>
              Consulta las cuentas registradas
              y administra sus accesos.
            </p>
          </div>

          <span className="usuarios-update" role="status">
            <i
              className={
                cargando
                  ? 'loading'
                  : errorCarga
                    ? 'warning'
                    : 'online'
              }
              aria-hidden="true"
            />

            {cargando
              ? 'Consultando servidor...'
              : errorCarga
                ? 'Datos sin verificar'
                : ultimaActualizacion
                  ? `Actualizado a las ${
                      ultimaActualizacion.toLocaleTimeString(
                        'es-PE',
                        {
                          timeZone: 'America/Lima',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false
                        }
                      )
                    }`
                  : 'Sin actualizar'}
          </span>
        </header>

        {/* FILTROS */}

        <div className="usuarios-filtros">

          <div className="usuarios-field">
            <label htmlFor="usuario-busqueda">
              Buscar usuario
            </label>

            <input
              id="usuario-busqueda"
              type="search"
              placeholder="Nombre o correo..."
              value={busqueda}
              onChange={evento => {
                setBusqueda(evento.target.value);
                setPagina(1);
              }}
            />
          </div>

          <div className="usuarios-field">
            <label htmlFor="usuario-filtro-rol">
              Rol
            </label>

            <select
              id="usuario-filtro-rol"
              value={filtroRol}
              onChange={evento => {
                setFiltroRol(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">
                Todos los roles
              </option>

              {Object.entries(ROLE_NAMES).map(
                ([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="usuarios-field">
            <label htmlFor="usuario-filtro-estado">
              Estado
            </label>

            <select
              id="usuario-filtro-estado"
              value={filtroEstado}
              onChange={evento => {
                setFiltroEstado(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">
                Todos los estados
              </option>

              <option value="activo">
                Activo
              </option>

              <option value="inactivo">
                Inactivo
              </option>
            </select>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={limpiarFiltros}
            disabled={
              !busqueda &&
              filtroRol === 'todos' &&
              filtroEstado === 'todos'
            }
          >
            Limpiar filtros
          </button>

        </div>

        {/* TABLA */}

        {cargando ? (
          <div className="usuarios-empty" role="status">
            <span
              className="usuarios-spinner"
              aria-hidden="true"
            />

            <strong>Cargando usuarios...</strong>

            <p>
              Consultando las cuentas registradas.
            </p>
          </div>

        ) : errorCarga && !datosDisponibles ? (
          <div className="usuarios-empty">
            <strong>Usuarios no disponibles</strong>

            <p>
              Actualiza los datos para consultar
              el listado de usuarios.
            </p>

            <button
              type="button"
              className="btn-secondary"
              onClick={cargar}
            >
              Reintentar
            </button>
          </div>

        ) : usuariosFiltrados.length === 0 ? (
          <div className="usuarios-empty">

            <strong>
              {usuarios.length
                ? 'No se encontraron usuarios'
                : 'No hay usuarios registrados'}
            </strong>

            <p>
              {usuarios.length
                ? 'Prueba con otro nombre, correo o cambia los filtros.'
                : 'Registra una cuenta para comenzar.'}
            </p>

            <button
              type="button"
              className="btn-secondary"
              onClick={
                usuarios.length
                  ? limpiarFiltros
                  : abrirNuevo
              }
              disabled={
                !usuarios.length &&
                operacionesBloqueadas
              }
            >
              {usuarios.length
                ? 'Limpiar filtros'
                : 'Registrar usuario'}
            </button>

          </div>

        ) : (
          <>

            <div
              className="table-scroll"
              role="region"
              aria-label="Tabla de usuarios registrados"
              tabIndex={0}
            >
              <table className="usuarios-table">

                <thead>
                  <tr>
                    <th scope="col">Usuario</th>
                    <th scope="col">Correo electrónico</th>
                    <th scope="col">Rol</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {usuariosVisibles.map(usuario => {
                    const propia =
                      esCuentaActual(usuario);

                    const restriccion =
                      motivoRestriccion(usuario);

                    const iniciales =
                      `${usuario.nombre.charAt(0)}${usuario.apellido.charAt(0)}`
                        .toUpperCase() || 'U';

                    return (
                      <tr key={usuario.idUsuario}>

                        <td>
                          <div className="usuario-identidad">

                            <span
                              className="usuario-avatar"
                              aria-hidden="true"
                            >
                              {iniciales}
                            </span>

                            <div>
                              <strong className="td-nombre">
                                {usuario.nombre}{' '}
                                {usuario.apellido}
                              </strong>

                              {propia && (
                                <small className="usuario-propio">
                                  Tu cuenta
                                </small>
                              )}
                            </div>

                          </div>
                        </td>

                        <td className="td-correo">
                          {usuario.correo}
                        </td>

                        <td>
                          <span
                            className={`badge-rol rol-${
                              usuario.rol.toLowerCase()
                            }`}
                          >
                            {ROLE_NAMES[usuario.rol] ||
                              usuario.rol ||
                              'Sin rol'}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`badge-estado ${
                              usuario.estado
                                ? 'activo'
                                : 'inactivo'
                            }`}
                          >
                            <span
                              className="dot"
                              aria-hidden="true"
                            />

                            {usuario.estado
                              ? 'Activo'
                              : 'Inactivo'}
                          </span>
                        </td>

                        <td>
                          <div className="action-buttons">

                            <button
                              type="button"
                              className="btn-action btn-edit"
                              onClick={() =>
                                abrirEdicion(usuario)
                              }
                              disabled={operacionesBloqueadas}
                              aria-label={`Editar ${usuario.correo}`}
                            >
                              Editar
                            </button>

                            <button
                              type="button"
                              className={`btn-action ${
                                usuario.estado
                                  ? 'btn-deactivate'
                                  : 'btn-activate'
                              }`}
                              disabled={
                                operacionesBloqueadas ||
                                (
                                  usuario.estado &&
                                  Boolean(restriccion)
                                )
                              }
                              onClick={() =>
                                abrirConfirmacion(
                                  usuario,
                                  usuario.estado
                                    ? 'desactivar'
                                    : 'activar'
                                )
                              }
                              aria-label={`${
                                usuario.estado
                                  ? 'Desactivar'
                                  : 'Activar'
                              } ${usuario.correo}`}
                            >
                              {usuario.estado
                                ? 'Desactivar'
                                : 'Activar'}
                            </button>

                            <button
                              type="button"
                              className="btn-action btn-delete"
                              onClick={() =>
                                abrirConfirmacion(
                                  usuario,
                                  'eliminar'
                                )
                              }
                              disabled={
                                operacionesBloqueadas ||
                                Boolean(restriccion)
                              }
                              aria-label={`Eliminar ${usuario.correo}`}
                            >
                              Eliminar
                            </button>

                          </div>

                          {restriccion && (
                            <small className="usuario-restriccion">
                              {restriccion}
                            </small>
                          )}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>

            {/* PAGINACIÓN */}

            <footer className="usuarios-pagination">

              <span aria-live="polite">
                Mostrando {inicio + 1}–
                {Math.min(
                  inicio + POR_PAGINA,
                  usuariosFiltrados.length
                )}
                {' '}de {usuariosFiltrados.length} usuarios
              </span>

              <div className="usuarios-pagination-controls">

                <button
                  type="button"
                  onClick={() =>
                    setPagina(paginaActual - 1)
                  }
                  disabled={paginaActual <= 1}
                  aria-label="Página anterior"
                >
                  ‹
                </button>

                <span>
                  Página {paginaActual} de {totalPaginas}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPagina(paginaActual + 1)
                  }
                  disabled={
                    paginaActual >= totalPaginas
                  }
                  aria-label="Página siguiente"
                >
                  ›
                </button>

              </div>
            </footer>
          </>
        )}

      </section>

      {/* MODALES */}

      {dialogo && (
        <dialog
          ref={modalRef}
          className="usuarios-modal"
          aria-labelledby="usuario-modal-titulo"
          aria-describedby="usuario-modal-descripcion"
          onCancel={evento => {
            evento.preventDefault();
            cerrarDialogo();
          }}
        >

          <header className="modal-title">
            <div>
              <p className="usuarios-eyebrow">
                GESTIÓN DE CUENTAS
              </p>

              <h2 id="usuario-modal-titulo">
                {tituloDialogo}
              </h2>

              <p id="usuario-modal-descripcion">
                {esFormulario
                  ? 'Completa los datos y permisos de la cuenta.'
                  : 'Verifica la cuenta antes de confirmar.'}
              </p>
            </div>

            <button
              type="button"
              className="btn-close-modal"
              onClick={cerrarDialogo}
              disabled={guardando}
              aria-label="Cerrar ventana"
            >
              ×
            </button>
          </header>

          {esFormulario ? (
            <form
              className="user-form"
              onSubmit={guardar}
            >

              <fieldset
                className="usuarios-fieldset"
                disabled={guardando}
              >

                <div className="form-grid">

                  <div className="usuarios-field">
                    <label htmlFor="usuario-nombre">
                      Nombre *
                    </label>

                    <input
                      id="usuario-nombre"
                      value={form.nombre}
                      onChange={evento =>
                        cambiarCampo(
                          'nombre',
                          evento.target.value
                        )
                      }
                      placeholder="Ej. Carlos"
                      maxLength={100}
                      data-foco-inicial
                      required
                    />
                  </div>

                  <div className="usuarios-field">
                    <label htmlFor="usuario-apellido">
                      Apellido *
                    </label>

                    <input
                      id="usuario-apellido"
                      value={form.apellido}
                      onChange={evento =>
                        cambiarCampo(
                          'apellido',
                          evento.target.value
                        )
                      }
                      placeholder="Ej. García"
                      maxLength={100}
                      required
                    />
                  </div>

                </div>

                <div className="usuarios-field">
                  <label htmlFor="usuario-correo">
                    Correo electrónico *
                  </label>

                  <input
                    id="usuario-correo"
                    type="email"
                    value={form.correo}
                    onChange={evento =>
                      cambiarCampo(
                        'correo',
                        evento.target.value
                      )
                    }
                    placeholder="usuario@pizzeria.com"
                    autoComplete="off"
                    maxLength={150}
                    required
                  />

                  <small>
                    Se utilizará para iniciar sesión.
                  </small>
                </div>

                <div className="usuarios-field">

                  <label htmlFor="usuario-password">
                    {dialogo === 'editar'
                      ? 'Nueva contraseña (opcional)'
                      : 'Contraseña inicial *'}
                  </label>

                  <div className="usuarios-password">

                    <input
                      id="usuario-password"
                      type={
                        mostrarPassword
                          ? 'text'
                          : 'password'
                      }
                      value={form.password}
                      onChange={evento =>
                        cambiarCampo(
                          'password',
                          evento.target.value
                        )
                      }
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      minLength={8}
                      maxLength={128}
                      required={dialogo === 'nuevo'}
                      aria-describedby="usuario-password-ayuda"
                    />

                    <button
                      type="button"
                      className="usuarios-password-toggle"
                      onClick={() =>
                        setMostrarPassword(
                          anterior => !anterior
                        )
                      }
                      aria-controls="usuario-password"
                      aria-label={
                        mostrarPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                    >
                      {mostrarPassword
                        ? 'Ocultar'
                        : 'Mostrar'}
                    </button>

                  </div>

                  <small id="usuario-password-ayuda">
                    {dialogo === 'editar'
                      ? 'Deja este campo vacío para conservar la contraseña actual.'
                      : 'Utiliza al menos 8 caracteres y una contraseña difícil de adivinar.'}
                  </small>

                </div>

                <div className="usuarios-field">

                  <label htmlFor="usuario-rol">
                    Rol del usuario *
                  </label>

                  <select
                    id="usuario-rol"
                    value={form.rol}
                    onChange={evento =>
                      cambiarCampo(
                        'rol',
                        evento.target.value
                      )
                    }
                    disabled={protegerRol}
                    required
                  >
                    {Object.entries(ROLE_NAMES).map(
                      ([valor, nombre]) => (
                        <option
                          key={valor}
                          value={valor}
                        >
                          {nombre}
                        </option>
                      )
                    )}
                  </select>

                  <small>
                    {DESCRIPCION_ROLES[form.rol]}
                  </small>

                </div>

                <div className="usuarios-active-panel">

                  <label className="user-active">

                    <input
                      type="checkbox"
                      checked={form.estado}
                      onChange={evento =>
                        cambiarCampo(
                          'estado',
                          evento.target.checked
                        )
                      }
                      disabled={protegerRol}
                    />

                    <div>
                      <strong>Cuenta activa</strong>

                      <small>
                        Permite el acceso al sistema.
                      </small>
                    </div>

                  </label>

                </div>

                {protegerRol && (
                  <div className="usuarios-warning">
                    Esta cuenta está protegida.
                    No puedes modificar su rol
                    ni desactivarla.
                  </div>
                )}

                <small className="usuarios-help">
                  * Campos obligatorios.
                </small>

              </fieldset>

              {errorFormulario && (
                <div className="form-alert" role="alert">
                  {errorFormulario}
                </div>
              )}

              <footer className="form-actions">

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : dialogo === 'editar'
                      ? 'Guardar cambios'
                      : 'Registrar usuario'}
                </button>

              </footer>
            </form>

          ) : (
            <div className="usuarios-confirmacion">

              <div
                className={`usuarios-confirm-icon ${dialogo}`}
                aria-hidden="true"
              >
                {dialogo === 'activar' ? '✓' : '!'}
              </div>

              <h3>
                {dialogo === 'eliminar'
                  ? '¿Eliminar este usuario?'
                  : dialogo === 'desactivar'
                    ? '¿Desactivar esta cuenta?'
                    : '¿Activar esta cuenta?'}
              </h3>

              <p className="usuarios-confirm-description">
                {dialogo === 'eliminar'
                  ? 'Esta operación elimina la cuenta y no se puede deshacer desde esta pantalla. Si solo necesitas restringir el acceso, utiliza Desactivar.'
                  : dialogo === 'desactivar'
                    ? 'La cuenta dejará de tener acceso al sistema, pero conservará su registro.'
                    : 'La cuenta volverá a tener acceso al sistema según su rol.'}
              </p>

              <div className="usuarios-confirm-detail">

                <div>
                  <span>Usuario</span>

                  <strong>
                    {seleccionado.nombre}{' '}
                    {seleccionado.apellido}
                  </strong>
                </div>

                <div>
                  <span>Correo</span>

                  <strong>
                    {seleccionado.correo}
                  </strong>
                </div>

                <div>
                  <span>Rol</span>

                  <strong>
                    {ROLE_NAMES[seleccionado.rol] ||
                      seleccionado.rol}
                  </strong>
                </div>

              </div>

              {errorFormulario && (
                <div className="form-alert" role="alert">
                  {errorFormulario}
                </div>
              )}

              <footer className="form-actions">

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                  data-foco-inicial
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className={
                    dialogo === 'eliminar'
                      ? 'btn-danger'
                      : 'btn-primary'
                  }
                  onClick={confirmarOperacion}
                  disabled={guardando}
                >
                  {guardando
                    ? 'Procesando...'
                    : dialogo === 'eliminar'
                      ? 'Eliminar usuario'
                      : dialogo === 'desactivar'
                        ? 'Desactivar cuenta'
                        : 'Activar cuenta'}
                </button>

              </footer>

            </div>
          )}

        </dialog>
      )}

      {/* AYUDA Y DOCUMENTACIÓN */}

      <details className="usuarios-documentacion">

        <summary>
          Consultar información sobre roles y permisos
        </summary>

        <div>

          {Object.entries(ROLE_NAMES).map(
            ([rol, nombre]) => (
              <p key={rol}>
                <strong>{nombre}:</strong>
                {' '}{DESCRIPCION_ROLES[rol]}
              </p>
            )
          )}

          <p>
            <strong>Desactivar:</strong> restringe
            el acceso conservando el usuario registrado.
          </p>

          <p>
            <strong>Eliminar:</strong> elimina la cuenta
            si el servidor permite la operación.
          </p>

          <p>
            <strong>Protección:</strong> no puedes
            desactivar tu propia cuenta ni dejar
            el sistema sin administradores activos.
          </p>

        </div>

      </details>

      <footer className="usuarios-footer">
        FOCARELA · Administración de usuarios y permisos
      </footer>

    </main>
  );
}

export default Usuarios;
````

## `front-jose/src/utils/errors.js`

``javascript
/**
 * Normaliza los errores que lanza la capa de API (fetch) para que las vistas
 * puedan mostrar siempre un mensaje útil sin depender de la forma exacta.
 */
export function getErrorMessage(error, fallback = 'Ocurrió un error inesperado. Inténtalo de nuevo.') {
  if (!error) return fallback;

  const data = error.response?.data;
  const desdeLista = Array.isArray(data?.listMessage)
    ? data.listMessage.filter(Boolean).join(' ')
    : '';

  const mensaje =
    desdeLista ||
    data?.message ||
    data?.error ||
    (typeof data === 'string' ? data : '') ||
    error.message;

  return String(mensaje || '').trim() || fallback;
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}

export function isAuthError(error) {
  return error?.response?.status === 401 || error?.response?.status === 403;
}
````

## `front-jose/src/utils/format.js`

``javascript
const LOCALE = 'es-PE';

export function formatCurrency(value) {
  const numero = Number(value);
  if (!Number.isFinite(numero)) return 'S/ 0.00';
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(numero);
}

export function formatDate(value) {
  if (!value) return '—';
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(fecha);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(fecha);
}

export function todayISO() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function toNumber(value, fallback = 0) {
  const numero = Number(value);
  return Number.isFinite(numero) ? numero : fallback;
}
````

## `front-jose/src/utils/router.js`

``javascript
/**
 * Enrutamiento mínimo basado en hash.
 * No requiere dependencias y funciona al abrir el build como archivo estático
 * o servido desde Spring Boot sin reglas de fallback para rutas profundas.
 */
export function getHashPath() {
  const hash = window.location.hash.replace(/^#/, '');
  return hash || '/';
}

export function navegar(path, { replace = false } = {}) {
  const destino = String(path || '/');
  const hash = `#${destino}`;

  if (window.location.hash === hash) return;

  if (replace) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState({}, '', url);
    window.dispatchEvent(new Event('hashchange'));
    return;
  }

  window.location.hash = destino;
}

/**
 * Si el usuario llega con una URL antigua tipo /admin/pedidos, la convierte
 * a la ruta hash equivalente para no perder el enlace.
 */
export function migrateLegacyAdminPath() {
  const { pathname, hash } = window.location;
  if (hash) return;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const suffix = pathname.replace(/^\/admin/, '') || '/dashboard';
    const destino = `/admin${suffix}`;
    window.history.replaceState({}, '', `/${window.location.search}#${destino}`);
    window.dispatchEvent(new Event('hashchange'));
  }
}
````

## `front-jose/src/utils/validation.ts`

``typescript
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CheckoutInput {
  nombre: string;
  telefono: string;
  correo: string;
  direccion: string;
  tipoEntrega: string;
}

export function isEmail(value: string): boolean {
  return EMAIL_REGEX.test(String(value ?? "").trim());
}

export function isPhonePE(value: string): boolean {
  return /^9\d{8}$/.test(String(value ?? "").trim());
}

export function required(value: string): boolean {
  return String(value ?? "").trim().length > 0;
}

export function maxLength(value: string, max: number): boolean {
  return String(value ?? "").trim().length <= max;
}

/**
 * Valida los datos mínimos del checkout del catálogo.
 * Devuelve un objeto { campo: mensaje } vacío cuando todo es correcto.
 */
export function validateCheckout({
  nombre,
  telefono,
  correo,
  direccion,
  tipoEntrega,
}: CheckoutInput): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!required(nombre)) {
    errores.nombre = "Ingresa tu nombre completo.";
  } else if (!maxLength(nombre, 100)) {
    errores.nombre = "El nombre no debe superar los 100 caracteres.";
  }

  if (!required(telefono)) {
    errores.telefono = "Ingresa tu teléfono.";
  } else if (!isPhonePE(telefono)) {
    errores.telefono = "Ingresa un celular válido de 9 dígitos (empieza con 9).";
  }

  if (correo && !isEmail(correo)) {
    errores.correo = "Ingresa un correo válido o déjalo vacío.";
  }

  if (!required(tipoEntrega)) {
    errores.tipoEntrega = "Elige cómo quieres recibir tu pedido.";
  }

  if (tipoEntrega === "Delivery" && !required(direccion)) {
    errores.direccion = "Ingresa la dirección de entrega.";
  }

  if (tipoEntrega !== "Delivery" && !maxLength(direccion, 200)) {
    errores.direccion = "La referencia no debe superar los 200 caracteres.";
  }

  return errores;
}
````

## Archivos eliminados

Estos archivos se retiraron por ser código muerto, duplicado o reemplazado por módulos compartidos:

- `front-jose/src/App.css`
- `front-jose/src/App.test.js`
- `front-jose/src/core/constants.js`
- `front-jose/src/layout/MainLayout.css`
- `front-jose/src/page/home/components/Header.tsx`
- `front-jose/src/page/home/components/QuantitySelector.tsx`
- `front-jose/src/reportWebVitals.js`
- `front-jose/src/services/pedidosService.js`


