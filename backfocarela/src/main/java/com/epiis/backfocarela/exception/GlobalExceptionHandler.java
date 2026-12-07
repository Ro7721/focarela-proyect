package com.epiis.backfocarela.exception;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Convierte las excepciones no controladas en respuestas JSON homogéneas.
 * El frontend ya entiende el formato { type, listMessage, message, success }.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(ResponseStatusException exception) {
        HttpStatus status = HttpStatus.resolve(exception.getStatusCode().value());
        if (status == null) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }
        String message = exception.getReason() == null
                ? "No se pudo completar la operación."
                : exception.getReason();
        return build(status, message);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException exception) {
        return build(HttpStatus.BAD_REQUEST, mensaje(exception, "Los datos enviados no son válidos."));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(IllegalStateException exception) {
        return build(HttpStatus.CONFLICT, mensaje(exception, "La operación no está permitida en el estado actual."));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleAccessDenied(AccessDeniedException exception) {
        return build(HttpStatus.FORBIDDEN, mensaje(exception, "No tienes permiso para esta operación."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(NoSuchElementException exception) {
        return build(HttpStatus.NOT_FOUND, mensaje(exception, "El recurso solicitado no existe."));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException exception) {
        List<String> errores = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.toList());
        if (errores.isEmpty()) {
            errores = List.of("Los datos enviados no son válidos.");
        }
        return build(HttpStatus.BAD_REQUEST, errores);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrity(DataIntegrityViolationException exception) {
        return build(HttpStatus.CONFLICT,
                "La operación entra en conflicto con datos existentes. Revisa los valores e inténtalo de nuevo.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadableBody(HttpMessageNotReadableException exception) {
        return build(HttpStatus.BAD_REQUEST, "El cuerpo de la solicitud no es válido o está mal formado.");
    }

    @ExceptionHandler({ MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class })
    public ResponseEntity<Map<String, Object>> handleBadParameter(Exception exception) {
        return build(HttpStatus.BAD_REQUEST, "Falta un parámetro obligatorio o su formato no es válido.");
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, Object>> handleRuntime(RuntimeException exception) {
        return build(HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocurrió un error inesperado. Inténtalo de nuevo o contacta al administrador.");
    }

    private String mensaje(Exception exception, String porDefecto) {
        String mensaje = exception.getMessage();
        return mensaje == null || mensaje.isBlank() ? porDefecto : mensaje;
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, String message) {
        return build(status, List.of(message));
    }

    private ResponseEntity<Map<String, Object>> build(HttpStatus status, List<String> messages) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "error");
        body.put("listMessage", messages);
        body.put("message", messages.isEmpty() ? "Ocurrió un error." : messages.get(0));
        body.put("success", false);
        return ResponseEntity.status(status).body(body);
    }
}
