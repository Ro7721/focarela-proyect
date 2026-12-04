package com.epiis.backfocarela.security;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

import com.epiis.backfocarela.model.Usuario;

class CustomUserDetailsTest {
    @Test
    void getAuthorities_mapsAdministratorRoleToAdminAuthority() {
        Usuario usuario = new Usuario();
        usuario.setRol("Administrador");

        CustomUserDetails userDetails = new CustomUserDetails(usuario);

        assertEquals("ROLE_ADMIN", userDetails.getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void getAuthorities_mapsCashierRoleToCashierAuthority() {
        for (String role : new String[] { "CAJERO", "Cajero", "ROLE_CAJERO" }) {
            Usuario usuario = new Usuario();
            usuario.setRol(role);

            CustomUserDetails userDetails = new CustomUserDetails(usuario);

            assertEquals("ROLE_CAJERO", userDetails.getAuthorities().iterator().next().getAuthority());
        }
    }
}
