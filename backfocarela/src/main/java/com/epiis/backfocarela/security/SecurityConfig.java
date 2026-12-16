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
import com.epiis.backfocarela.exception.ApiErrorResponse;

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
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, exception) ->
                                ApiErrorResponse.write(response, 401, "Se requiere autenticación."))
                        .accessDeniedHandler((request, response, exception) ->
                                ApiErrorResponse.write(response, 403, "No tienes permiso para esta operación.")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs/**", "/openapi.yaml")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/usuario/login", "/api/publico/pedidos").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/publico/pedidos/seguimiento").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/publico/pedidos/*").permitAll()

                        // Los productos activos son el único catálogo público.
                        .requestMatchers(HttpMethod.GET, "/producto/admin/listar").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/producto/listar", "/producto/buscar",
                                "/producto/buscar/**", "/producto/categoria/**", "/categoria/listar").permitAll()
                        .requestMatchers("/usuario/**").hasRole("ADMIN")
                        .requestMatchers("/producto/**", "/categoria/**").hasRole("ADMIN")

                        // Stream exclusivamente para personal; el JWT se valida desde el query param.
                        .requestMatchers(HttpMethod.GET, "/api/staff/pedidos/stream")
                                .hasAnyRole("ADMIN", "CAJERO", "COCINA")
                        // Lecturas de pedidos y su detalle están disponibles para los tres roles operativos.
                        .requestMatchers(HttpMethod.GET, "/pedido/listar", "/pedido/buscar/**",
                                "/pedido/*/detalle")
                                .hasAnyRole("ADMIN", "CAJERO", "COCINA")
                        .requestMatchers(HttpMethod.POST, "/pedido/insertar")
                                .hasAnyRole("ADMIN", "CAJERO")
                        .requestMatchers(HttpMethod.PUT, "/pedido/actualizar/**")
                                .hasAnyRole("ADMIN", "CAJERO", "COCINA")
                        .requestMatchers(HttpMethod.DELETE, "/pedido/eliminar/**").hasRole("ADMIN")

                        .requestMatchers("/venta/**", "/comprobante/**", "/caja/**", "/cliente/**")
                                .hasAnyRole("ADMIN", "CAJERO")
                        .requestMatchers("/gasto/**", "/categoria-gasto/**", "/inventario/**",
                                "/detalle-venta/**")
                                .hasRole("ADMIN")
                        .anyRequest().denyAll())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
