package com.epiis.backfocarela.security;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.exception.ApiErrorResponse;

import jakarta.servlet.FilterChain;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private static final String SSE_SECURITY_CONTEXT_ATTRIBUTE =
            JwtAuthenticationFilter.class.getName() + ".SSE_SECURITY_CONTEXT";

    private final JwtService jwtService;
    private final UsuarioRepo usuarioRepo;

    public JwtAuthenticationFilter(JwtService jwtService, UsuarioRepo usuarioRepo) {
        this.jwtService = jwtService;
        this.usuarioRepo = usuarioRepo;
    }

    @Override
    protected boolean shouldNotFilterAsyncDispatch() {
        // Spring Security vuelve a autorizar el despacho ASYNC del stream. Solo
        // ese endpoint necesita restaurar el contexto autenticado en la petición.
        return false;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getDispatcherType() == DispatcherType.ASYNC && !isStreamRoute(request);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        boolean streamRoute = isStreamRoute(request);

        if (streamRoute && request.getDispatcherType() == DispatcherType.ASYNC) {
            Object savedContext = request.getAttribute(SSE_SECURITY_CONTEXT_ATTRIBUTE);
            if (savedContext instanceof SecurityContext context
                    && context.getAuthentication() != null
                    && context.getAuthentication().isAuthenticated()) {
                SecurityContextHolder.setContext(context);
                filterChain.doFilter(request, response);
            } else if (!response.isCommitted()) {
                ApiErrorResponse.write(response, HttpStatus.UNAUTHORIZED.value(),
                        "Se requiere un token JWT válido.");
            }
            // Si ya se comprometió una respuesta SSE sin contexto, no se intenta
            // escribir una segunda respuesta HTTP sobre ella.
            return;
        }
        String token;
        if (streamRoute) {
            token = request.getParameter("token");
            if (token == null || token.isBlank()) {
                ApiErrorResponse.write(response, HttpStatus.UNAUTHORIZED.value(), "Se requiere un token JWT válido.");
                return;
            }
        } else {
            String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                filterChain.doFilter(request, response);
                return;
            }
            token = authorization.substring(7).trim();
        }

        try {
            String userId = jwtService.validateAndGetUserId(token);
            Usuario usuario = usuarioRepo.findById(userId).orElse(null);
            if (usuario == null || !Boolean.TRUE.equals(usuario.getEstado())) {
                if (streamRoute) {
                    ApiErrorResponse.write(response, HttpStatus.UNAUTHORIZED.value(), "Usuario inexistente o inactivo.");
                } else {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Usuario inexistente o inactivo.");
                }
                return;
            }

            CustomUserDetails userDetails = new CustomUserDetails(usuario);
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            if (streamRoute) {
                request.setAttribute(SSE_SECURITY_CONTEXT_ATTRIBUTE, context);
            }
        } catch (JwtValidationException exception) {
            SecurityContextHolder.clearContext();
            if (streamRoute) {
                ApiErrorResponse.write(response, HttpStatus.UNAUTHORIZED.value(), "Token JWT inválido o vencido.");
            } else {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, exception.getMessage());
            }
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean isStreamRoute(HttpServletRequest request) {
        return "GET".equals(request.getMethod())
                && "/api/staff/pedidos/stream".equals(request.getServletPath());
    }
}
