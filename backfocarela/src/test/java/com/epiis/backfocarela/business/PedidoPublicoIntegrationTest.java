package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import jakarta.validation.Validator;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.repository.ProductoRepo;

/**
 * Pruebas de servicio contra la base configurada. Cada prueba revierte su
 * transacción y requiere el esquema y un producto activo con precio.
 */
@SpringBootTest
@Transactional
class PedidoPublicoIntegrationTest {
    @Autowired private BusinessPedidoPublico business;
    @Autowired private BusinessPedido businessPedido;
    @Autowired private Validator validator;
    @Autowired private IdempotenciaPedidoPublico idempotencia;
    @Autowired private SeguimientoPedidoPublico seguimiento;
    @Autowired private ProductoRepo productos;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PlatformTransactionManager transactionManager;
    private Producto producto;
    private RequestPedidoPublico solicitud;

    @BeforeEach
    void preparar() {
        producto = productos.findByEstadoTrue().stream()
                .filter(p -> p.getPrecio() != null && p.getPrecio().signum() >= 0)
                .findFirst().orElseThrow(() -> new IllegalStateException("Se requiere un producto activo de prueba."));
        RequestDetallePedido detalle = new RequestDetallePedido();
        detalle.setIdProducto(producto.getIdProducto());
        detalle.setCantidad(2);
        solicitud = new RequestPedidoPublico();
        solicitud.setNombre("Prueba Integracion");
        solicitud.setTelefono("987654321");
        solicitud.setTipoEntrega("RECOJO");
        solicitud.setDetalles(List.of(detalle));
    }

    @Test
    void persisteSinUsuarioYCalculaPrecioPersistido() {
        var resultado = business.crear(solicitud);
        assertNull(resultado.getIdUsuario());
        assertEquals(0, producto.getPrecio().multiply(BigDecimal.valueOf(2)).compareTo(resultado.getTotal()));
        assertEquals(1, jdbc.queryForObject(
                "SELECT COUNT(*) FROM Pedido WHERE idPedido=? AND idUsuario IS NULL",
                Integer.class, resultado.getIdPedido()));
    }

    @Test
    void seguimientoDevuelveDatosMinimosYNoInformacionPersonal() {
        var creado = business.crear(solicitud);
        var resultado = seguimiento.consultar(creado.getIdPedido());
        assertEquals(creado.getIdPedido(), resultado.codigo());
        assertEquals(creado.getNumOrden(), resultado.numOrden());
        assertEquals("Pendiente", resultado.estado());
        assertEquals("Para llevar", resultado.tipoEntrega());
        assertEquals(creado.getFecha(), resultado.fecha());
        assertEquals(5, resultado.getClass().getRecordComponents().length);
        assertFalse(java.util.Arrays.stream(resultado.getClass().getRecordComponents())
                .anyMatch(c -> List.of("nombre", "telefono", "direccion", "cliente").contains(c.getName())));
    }

    @Test
    void seguimientoNoRevelaSiElCodigoNoEsValidoONoExiste() {
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultar("no-es-uuid")).getStatusCode().value());
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultar(UUID.randomUUID().toString())).getStatusCode().value());
    }

    @Test
    void cocinaActualizaEstadoYSeguimientoReflejaElCambio() {
        var creado = business.crear(solicitud);
        var autenticacion = new UsernamePasswordAuthenticationToken("cocina-prueba", null,
                List.of(new SimpleGrantedAuthority("ROLE_COCINA")));
        SecurityContextHolder.getContext().setAuthentication(autenticacion);
        try {
            RequestPedido actualizacion = new RequestPedido();
            actualizacion.setEstado("En cocina");
            businessPedido.update(creado.getIdPedido(), actualizacion);
            assertEquals("En cocina", seguimiento.consultar(creado.getIdPedido()).estado());
            actualizacion.setEstado("Listo");
            businessPedido.update(creado.getIdPedido(), actualizacion);
            assertEquals("Listo", seguimiento.consultar(creado.getIdPedido()).estado());
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    @Test
    void repeticionDevuelveMismoPedidoYClaveConDatosDistintosDaConflicto() {
        String clave = UUID.randomUUID().toString();
        var primero = idempotencia.crear(clave, solicitud);
        var segundo = idempotencia.crear(clave, solicitud);
        assertEquals(primero.codigo(), segundo.codigo());
        assertEquals(1, jdbc.queryForObject(
                "SELECT COUNT(*) FROM Pedido WHERE idPedido=?", Integer.class, primero.codigo()));
        solicitud.setNombre("Otro Nombre");
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> idempotencia.crear(clave, solicitud));
        assertEquals(409, error.getStatusCode().value());
    }

    @Test
    void claveExpiradaCreaPedidoNuevo() {
        String clave = UUID.randomUUID().toString();
        var primero = idempotencia.crear(clave, solicitud);
        jdbc.update("UPDATE idempotencia_pedido_publico SET vence_en='2000-01-01' WHERE clave=?", clave);
        var segundo = idempotencia.crear(clave, solicitud);
        assertNotEquals(primero.codigo(), segundo.codigo());
    }

    @Test
    void validaLosDatosBasicos() {
        solicitud.setNombre(" ");
        assertFalse(validator.validate(solicitud).isEmpty());
        solicitud.setNombre("Prueba Integracion");
        solicitud.setTelefono("123");
        assertFalse(validator.validate(solicitud).isEmpty());
        solicitud.setTelefono("987654321");
        solicitud.setTipoEntrega("DELIVERY");
        assertThrows(IllegalArgumentException.class, () -> business.crear(solicitud));
    }

    @Test
    void rechazaCantidadesInvalidasYExcesoDeItems() {
        var detalle = solicitud.getDetalles().get(0);
        for (int cantidad : new int[] {0, -1, 51}) {
            detalle.setCantidad(cantidad);
            assertFalse(validator.validate(solicitud).isEmpty());
        }
        detalle.setCantidad(1);
        solicitud.setDetalles(java.util.Collections.nCopies(31, detalle));
        assertFalse(validator.validate(solicitud).isEmpty());
    }

    @Test
    void productoInexistenteRevierteClientePedidoYClave() {
        String nombre = "Prueba Atomicidad";
        String clave = UUID.randomUUID().toString();
        solicitud.setNombre(nombre);
        solicitud.getDetalles().get(0).setIdProducto(UUID.randomUUID().toString());
        TransactionTemplate transaccion = new TransactionTemplate(transactionManager);
        transaccion.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        assertThrows(IllegalArgumentException.class,
                () -> transaccion.execute(status -> idempotencia.crear(clave, solicitud)));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM Cliente WHERE nombre=?",
                Integer.class, nombre));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM idempotencia_pedido_publico WHERE clave=?",
                Integer.class, clave));
    }

    @Test
    void rechazaProductoInactivo() {
        producto.setEstado(false);
        productos.saveAndFlush(producto);
        assertThrows(IllegalArgumentException.class, () -> business.crear(solicitud));
    }
}
