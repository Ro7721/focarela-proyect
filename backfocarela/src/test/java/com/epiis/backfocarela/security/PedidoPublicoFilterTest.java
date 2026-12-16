package com.epiis.backfocarela.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

class PedidoPublicoFilterTest {
    private PedidoPublicoFilter filter;

    @BeforeEach
    void setUp() {
        filter = new PedidoPublicoFilter();
        ReflectionTestUtils.setField(filter, "maxBytes", 16);
        ReflectionTestUtils.setField(filter, "maxSolicitudes", 2);
        ReflectionTestUtils.setField(filter, "ventanaMs", 600000L);
        ReflectionTestUtils.setField(filter, "maxIps", 10);
        ReflectionTestUtils.setField(filter, "maxConsultasSeguimiento", 2);
        ReflectionTestUtils.setField(filter, "ventanaSeguimientoMs", 600000L);
        ReflectionTestUtils.setField(filter, "maxConsultasSeguimientoPorOrden", 2);
        ReflectionTestUtils.setField(filter, "ventanaSeguimientoPorOrdenMs", 600000L);
    }

    private int enviar(String ip, String contenido) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/publico/pedidos");
        request.setServletPath("/api/publico/pedidos");
        request.setRemoteAddr(ip);
        request.setContent(contenido.getBytes(StandardCharsets.UTF_8));
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void limitaPorDireccionReal() throws Exception {
        assertEquals(200, enviar("192.0.2.1", "{}"));
        assertEquals(200, enviar("192.0.2.1", "{}"));
        assertEquals(429, enviar("192.0.2.1", "{}"));
        assertEquals(200, enviar("192.0.2.2", "{}"));
    }

    @Test
    void rechazaCuerpoExcesivo() throws Exception {
        assertEquals(413, enviar("192.0.2.3", "12345678901234567"));
    }

    @Test
    void limitaConsultasDeSeguimientoSinCompartirContadorDeCreacion() throws Exception {
        assertEquals(200, consultar("192.0.2.4"));
        assertEquals(200, consultar("192.0.2.4"));
        assertEquals(429, consultar("192.0.2.4"));
        assertEquals(200, enviar("192.0.2.4", "{}"));
    }

    private int consultar(String ip) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/publico/pedidos/abc");
        request.setServletPath("/api/publico/pedidos/abc");
        request.setRemoteAddr(ip);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void limitePorNumeroTieneContadorSeparadoYProporcionaReintento() throws Exception {
        assertEquals(200, consultarPorNumero("192.0.2.5").getStatus());
        assertEquals(200, consultarPorNumero("192.0.2.5").getStatus());
        var bloqueada = consultarPorNumero("192.0.2.5");
        assertEquals(429, bloqueada.getStatus());
        assertEquals("600", bloqueada.getHeader("Retry-After"));
        assertEquals(200, consultar("192.0.2.5"));
    }

    private MockHttpServletResponse consultarPorNumero(String ip) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/publico/pedidos/seguimiento");
        request.setServletPath("/api/publico/pedidos/seguimiento");
        request.setRemoteAddr(ip);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response;
    }
}
