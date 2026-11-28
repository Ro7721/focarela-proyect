package com.epiis.backfocarela.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class JwtService {
    private static final String ALGORITHM = "HmacSHA256";
    private static final String JWT_HEADER = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

    private final String secret;
    private final long expirationMs;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${security.jwt.secret:}") String secret,
            @Value("${security.jwt.expiration-ms:900000}") long expirationMs,
            ObjectMapper objectMapper) {
        this.secret = secret;
        this.expirationMs = expirationMs;
        this.objectMapper = objectMapper;
    }

    public IssuedToken issue(String userId, String email, String role) {
        Instant expiresAt = Instant.now().plusMillis(expirationMs);
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", userId);
        claims.put("email", email);
        claims.put("role", role);
        claims.put("iat", Instant.now().getEpochSecond());
        claims.put("exp", expiresAt.getEpochSecond());

        try {
            String header = encode(JWT_HEADER.getBytes(StandardCharsets.UTF_8));
            String payload = encode(objectMapper.writeValueAsBytes(claims));
            String content = header + "." + payload;
            return new IssuedToken(content + "." + encode(sign(content)), expiresAt);
        } catch (JacksonException exception) {
            throw new IllegalStateException("No se pudo generar el token de acceso.", exception);
        }
    }

    public String validateAndGetUserId(String token) {
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3) {
            throw new JwtValidationException("Token JWT malformado.");
        }

        try {
            JsonNode header = objectMapper.readTree(Base64.getUrlDecoder().decode(parts[0]));
            if (!"HS256".equals(header.path("alg").asText())
                    || !"JWT".equals(header.path("typ").asText())) {
                throw new JwtValidationException("Algoritmo JWT no permitido.");
            }

            byte[] expected = sign(parts[0] + "." + parts[1]);
            byte[] actual = Base64.getUrlDecoder().decode(parts[2]);
            if (!MessageDigest.isEqual(expected, actual)) {
                throw new JwtValidationException("Firma JWT inválida.");
            }

            JsonNode claims = objectMapper.readTree(Base64.getUrlDecoder().decode(parts[1]));
            long expiration = claims.path("exp").asLong(0);
            String userId = claims.path("sub").asText("");
            if (expiration <= Instant.now().getEpochSecond() || userId.isBlank()) {
                throw new JwtValidationException("Token JWT vencido o incompleto.");
            }
            return userId;
        } catch (IllegalArgumentException | JacksonException exception) {
            throw new JwtValidationException("Token JWT inválido.", exception);
        }
    }

    private byte[] sign(String content) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "Configure FOCARELA_JWT_SECRET con un secreto aleatorio de al menos 32 bytes.");
        }
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return mac.doFinal(content.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("No se pudo firmar el token de acceso.", exception);
        }
    }

    private String encode(byte[] value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    }

    public record IssuedToken(String value, Instant expiresAt) {
    }
}
