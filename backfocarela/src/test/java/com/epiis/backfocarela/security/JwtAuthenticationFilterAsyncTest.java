package com.epiis.backfocarela.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import tools.jackson.databind.ObjectMapper;

import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.UsuarioRepo;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;

class JwtAuthenticationFilterAsyncTest {
    private JwtAuthenticationFilter filter;
    private AtomicInteger tokenValidations;
    private AtomicInteger userLookups;
    private String token;

    @BeforeEach
    void setUp() {
        JwtService issuer = new JwtService("test-secret-with-at-least-32-bytes-long", 900_000L, new ObjectMapper());
        token = issuer.issue("user-1", "cocina@example.test", "COCINA").value();
        tokenValidations = new AtomicInteger();
        userLookups = new AtomicInteger();

        Usuario usuario = new Usuario();
        usuario.setIdUsuario("user-1");
        usuario.setCorreo("cocina@example.test");
        usuario.setPassword("hash");
        usuario.setRol("COCINA");
        usuario.setEstado(true);
        UsuarioRepo usuarioRepo = (UsuarioRepo) Proxy.newProxyInstance(
                UsuarioRepo.class.getClassLoader(), new Class<?>[] { UsuarioRepo.class },
                (proxy, method, args) -> {
                    if ("findById".equals(method.getName())) {
                        userLookups.incrementAndGet();
                        return Optional.of(usuario);
                    }
                    throw new UnsupportedOperationException("Método no esperado en este test: " + method.getName());
                });

        filter = new JwtAuthenticationFilter(new JwtService("test-secret-with-at-least-32-bytes-long",
                900_000L, new ObjectMapper()) {
            @Override
            public String validateAndGetUserId(String candidate) {
                tokenValidations.incrementAndGet();
                return super.validateAndGetUserId(candidate);
            }
        }, usuarioRepo);
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void restoresAuthenticatedContextForSseAsyncDispatchWithoutRevalidatingToken() throws Exception {
        MockHttpServletRequest request = streamRequest(DispatcherType.REQUEST);
        request.setParameter("token", token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain initialChain = (req, res) -> assertEquals("ROLE_COCINA",
                SecurityContextHolder.getContext().getAuthentication().getAuthorities()
                        .iterator().next().getAuthority());

        filter.doFilter(request, response, initialChain);
        SecurityContextHolder.clearContext(); // Simulate cleanup after the initial servlet dispatch.
        request.setDispatcherType(DispatcherType.ASYNC);

        final Authentication[] asyncAuthentication = new Authentication[1];
        filter.doFilter(request, response, (req, res) ->
                asyncAuthentication[0] = SecurityContextHolder.getContext().getAuthentication());

        assertNotNull(asyncAuthentication[0]);
        assertTrue(asyncAuthentication[0].isAuthenticated());
        assertTrue(asyncAuthentication[0].getAuthorities().stream()
                .anyMatch(authority -> "ROLE_COCINA".equals(authority.getAuthority())));
        assertEquals(1, tokenValidations.get(), "El JWT se valida al abrir, no en el despacho ASYNC.");
        assertEquals(1, userLookups.get(), "El usuario se consulta al abrir, no en el despacho ASYNC.");
    }

    @Test
    void doesNotAttemptToWriteErrorWhenAsyncSseResponseIsAlreadyCommitted() throws Exception {
        MockHttpServletRequest request = streamRequest(DispatcherType.ASYNC);
        MockHttpServletResponse response = new MockHttpServletResponse();
        response.flushBuffer();

        filter.doFilter(request, response, (req, res) -> {
            throw new AssertionError("An async dispatch without a saved context must not continue.");
        });

        assertTrue(response.isCommitted());
        assertEquals(0, tokenValidations.get());
    }

    private MockHttpServletRequest streamRequest(DispatcherType dispatcherType) {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/staff/pedidos/stream");
        request.setServletPath("/api/staff/pedidos/stream");
        request.setDispatcherType(dispatcherType);
        return request;
    }
}
