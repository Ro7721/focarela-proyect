package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import java.lang.reflect.Proxy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Cliente;
import com.epiis.backfocarela.repository.PedidoRepo;

class SeguimientoPedidoPublicoTest {
    private PedidoRepo pedidos;
    private SeguimientoPedidoPublico seguimiento;

    @BeforeEach
    void setUp() {
        pedidos = (PedidoRepo) Proxy.newProxyInstance(PedidoRepo.class.getClassLoader(),
                new Class<?>[] { PedidoRepo.class }, (proxy, method, args) -> {
                    if ("findForPublicTracking".equals(method.getName())) return Optional.empty();
                    if ("findForPublicTrackingByOrderAndPhone".equals(method.getName())) return java.util.List.of();
                    throw new UnsupportedOperationException(method.getName());
                });
        seguimiento = new SeguimientoPedidoPublico(pedidos);
    }

    @Test
    void devuelveSoloCamposMinimosDeSeguimiento() {
        String codigo = UUID.randomUUID().toString();
        LocalDateTime fecha = LocalDateTime.now();
        Pedido pedido = new Pedido();
        pedido.setIdPedido(codigo);
        pedido.setNumOrden(12);
        pedido.setEstado("En cocina");
        pedido.setTipoEntrega("Para llevar");
        pedido.setFecha(fecha);
        pedidos = (PedidoRepo) Proxy.newProxyInstance(PedidoRepo.class.getClassLoader(),
                new Class<?>[] { PedidoRepo.class }, (proxy, method, args) ->
                        "findForPublicTracking".equals(method.getName()) ? Optional.of(pedido)
                                : Optional.empty());
        seguimiento = new SeguimientoPedidoPublico(pedidos);

        var response = seguimiento.consultar(codigo);

        assertEquals(codigo, response.codigo());
        assertEquals(12, response.numOrden());
        assertEquals("En cocina", response.estado());
        assertEquals("Para llevar", response.tipoEntrega());
        assertEquals(fecha, response.fecha());
        assertArrayEquals(new String[] {"codigo", "numOrden", "estado", "tipoEntrega", "fecha"},
                java.util.Arrays.stream(response.getClass().getRecordComponents())
                        .map(java.lang.reflect.RecordComponent::getName).toArray(String[]::new));
    }

    @Test
    void codigoInvalidoYPedidoInexistenteDevuelvenElMismo404() {
        ResponseStatusException invalido = assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultar("no-es-uuid"));
        assertEquals(HttpStatus.NOT_FOUND, invalido.getStatusCode());
        String inexistente = UUID.randomUUID().toString();
        ResponseStatusException ausente = assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultar(inexistente));
        assertEquals(HttpStatus.NOT_FOUND, ausente.getStatusCode());
        assertEquals(invalido.getReason(), ausente.getReason());
    }

    @Test
    void consultaPorOrdenYTelefonoDevuelveSoloDatosDeSeguimiento() {
        Pedido pedido = new Pedido();
        pedido.setNumOrden(20);
        pedido.setEstado("Listo");
        pedido.setTipoEntrega("RECOJO");
        pedido.setFecha(LocalDateTime.of(2026, 12, 11, 12, 0));
        Cliente cliente = new Cliente();
        cliente.setTelefono("987654321");
        pedido.setCliente(cliente);
        pedidos = (PedidoRepo) Proxy.newProxyInstance(PedidoRepo.class.getClassLoader(),
                new Class<?>[] { PedidoRepo.class }, (proxy, method, args) ->
                        "findForPublicTrackingByOrderAndPhone".equals(method.getName())
                                ? java.util.List.of(pedido) : Optional.empty());
        seguimiento = new SeguimientoPedidoPublico(pedidos);

        var response = seguimiento.consultarPorOrden(20, "987654321");

        assertEquals(20, response.numOrden());
        assertEquals("Listo", response.estado());
        assertEquals("RECOJO", response.tipoEntrega());
        assertEquals(pedido.getFecha(), response.fecha());
        assertArrayEquals(new String[] {"numOrden", "estado", "tipoEntrega", "fecha"},
                java.util.Arrays.stream(response.getClass().getRecordComponents())
                        .map(java.lang.reflect.RecordComponent::getName).toArray(String[]::new));
    }

    @Test
    void validaNumeroYTelefonoYOcultaLaDiferenciaEntreAusenteYTelefonoIncorrecto() {
        ResponseStatusException numeroInvalido = assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultarPorOrden(0, "987654321"));
        assertEquals(HttpStatus.BAD_REQUEST, numeroInvalido.getStatusCode());
        ResponseStatusException telefonoInvalido = assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultarPorOrden(20, "123"));
        assertEquals(HttpStatus.BAD_REQUEST, telefonoInvalido.getStatusCode());
        ResponseStatusException ausente = assertThrows(ResponseStatusException.class,
                () -> seguimiento.consultarPorOrden(20, "987654321"));
        assertEquals(HttpStatus.NOT_FOUND, ausente.getStatusCode());
        assertEquals("No se encontró el pedido.", ausente.getReason());
    }
}
