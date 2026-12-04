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
                        .requestMatchers(HttpMethod.POST, "/usuario/login", "/usuario/insertar").permitAll()
                        // El catálogo es público para que los clientes puedan explorar antes de iniciar sesión.
                        // Las operaciones de escritura de producto y categoría siguen protegidas abajo.
                        .requestMatchers(HttpMethod.GET, "/producto/**", "/categoria/listar").permitAll()
                        .requestMatchers(HttpMethod.POST, "/pedido/publico", "/pedido/publico/consulta").permitAll()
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
