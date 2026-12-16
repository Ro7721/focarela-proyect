package com.epiis.backfocarela.controller;

import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import com.epiis.backfocarela.business.IdempotenciaPedidoPublico;
import com.epiis.backfocarela.business.SeguimientoPedidoPublico;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponseSeguimientoPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponseSeguimientoPedidoPorOrden;

@RestController
public class PedidoPublicoController {
    private final IdempotenciaPedidoPublico pedidos;
    private final SeguimientoPedidoPublico seguimiento;

    public PedidoPublicoController(IdempotenciaPedidoPublico pedidos, SeguimientoPedidoPublico seguimiento) {
        this.pedidos = pedidos;
        this.seguimiento = seguimiento;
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

    @GetMapping("/api/publico/pedidos/{codigo}")
    public ResponseSeguimientoPedidoPublico consultar(@PathVariable String codigo) {
        return seguimiento.consultar(codigo);
    }

    @GetMapping("/api/publico/pedidos/seguimiento")
    public ResponseSeguimientoPedidoPorOrden consultarPorOrden(
            @org.springframework.web.bind.annotation.RequestParam Integer numOrden,
            @org.springframework.web.bind.annotation.RequestParam String telefono) {
        return seguimiento.consultarPorOrden(numOrden, telefono);
    }
}
