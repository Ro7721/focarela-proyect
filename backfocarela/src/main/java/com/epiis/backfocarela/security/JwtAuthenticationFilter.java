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
			System.out.println("========== SEGURIDAD ==========");
System.out.println("Ruta: " + request.getRequestURI());
System.out.println("Metodo: " + request.getMethod());
System.out.println("Rol en BD: " + usuario.getRol());
System.out.println("Autoridades: " + userDetails.getAuthorities());
System.out.println("===============================");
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
