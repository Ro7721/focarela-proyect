package com.epiis.backfocarela.exception;

import java.io.IOException;

import jakarta.servlet.http.HttpServletResponse;

public final class ApiErrorResponse {
    private ApiErrorResponse() {}

    public static void write(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        String safe = message == null ? "No se pudo procesar la solicitud." : message
                .replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\r", "\\r").replace("\n", "\\n");
        response.getWriter().write("{\"type\":\"error\",\"message\":\"" + safe
                + "\",\"listMessage\":[\"" + safe + "\"],\"success\":false}");
    }
}
