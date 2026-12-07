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
}
