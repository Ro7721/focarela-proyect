package com.epiis.backfocarela.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.json.JsonMapper;

class JwtServiceTest {
    private static final String SECRET = "a-random-secret-with-at-least-32-bytes";

    @Test
    void issueAndValidate_returnsSubjectFromSignedToken() {
        JwtService jwtService = new JwtService(SECRET, 900_000, JsonMapper.builder().build());

        JwtService.IssuedToken token = jwtService.issue("user-123", "user@example.com", "ADMIN");

        assertEquals("user-123", jwtService.validateAndGetUserId(token.value()));
    }

    @Test
    void validate_rejectsAlteredToken() {
        JwtService jwtService = new JwtService(SECRET, 900_000, JsonMapper.builder().build());
        String token = jwtService.issue("user-123", "user@example.com", "ADMIN").value();
        String[] parts = token.split("\\.");
        String modified = parts[0] + "." + parts[1] + "." + parts[2] + "x";

        assertThrows(JwtValidationException.class, () -> jwtService.validateAndGetUserId(modified));
    }

    @Test
    void validate_rejectsExpiredToken() {
        JwtService jwtService = new JwtService(SECRET, -1, JsonMapper.builder().build());
        String token = jwtService.issue("user-123", "user@example.com", "ADMIN").value();

        assertThrows(JwtValidationException.class, () -> jwtService.validateAndGetUserId(token));
    }
}
