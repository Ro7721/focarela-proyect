package com.epiis.backfocarela.security;

import java.util.Collection;
import java.util.Collections;
import java.util.Locale;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.epiis.backfocarela.model.Usuario;

public class CustomUserDetails implements UserDetails {
    private final transient Usuario usuario;

    public CustomUserDetails(Usuario usuario) {
        this.usuario = usuario;
    };

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        String rol = usuario.getRol();
        if (rol == null || rol.isBlank()) {
            return Collections.emptyList();
        }
        String authority = rol.trim().toUpperCase(Locale.ROOT);
        if (authority.startsWith("ROLE_")) {
            authority = authority.substring("ROLE_".length());
        }
        if ("ADMINISTRADOR".equals(authority) || "AMIN".equals(authority)) {
            authority = "ADMIN";
        }
        return Collections.singleton(new SimpleGrantedAuthority("ROLE_" + authority));
    }

    @Override
    public String getPassword() {
        return usuario.getPassword();
    }

    @Override
    public String getUsername() {
        return usuario.getCorreo();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return Boolean.TRUE.equals(usuario.getEstado());
    }

    public Usuario getUsuario() {
        return usuario;
    }
}
