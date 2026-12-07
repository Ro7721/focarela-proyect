package com.epiis.backfocarela.controller;

import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestHeader;
import com.epiis.backfocarela.business.IdempotenciaPedidoPublico;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;

@RestController
public class PedidoPublicoController {
    private final IdempotenciaPedidoPublico pedidos;

    public PedidoPublicoController(IdempotenciaPedidoPublico pedidos) {
        this.pedidos = pedidos;
    }

    public record Confirmacion(String codigo, String estado, BigDecimal total, Integer numOrden) {}

    @PostMapping("/api/publico/pedidos")
    public ResponseEntity<Confirmacion> crear(@RequestHeader("Idempotency-Key") String clave,
                                               @Valid @RequestBody RequestPedidoPublico request) {
        if (request.getSitioWeb() != null && !request.getSitioWeb().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se pudo procesar la solicitud.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidos.crear(clave, request));
    }
}
