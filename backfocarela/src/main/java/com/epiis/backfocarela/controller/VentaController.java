package com.epiis.backfocarela.controller;

import java.sql.Date;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.epiis.backfocarela.business.BusinessVenta;
import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.dto.response.ResponseVenta;

@RestController
@RequestMapping(path = "venta")
public class VentaController {
    private final BusinessVenta businessVenta;

    public VentaController(BusinessVenta businessVenta) {
        this.businessVenta = businessVenta;
    }

    // Crear
    @PostMapping(path = "insertar")
    public ResponseEntity<ResponseVenta> insertar(
            @RequestBody RequestVenta request) {

        return ResponseEntity.ok(businessVenta.insert(request));
    }

    // Listar todos
    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseVenta>> listar() {

        return ResponseEntity.ok(businessVenta.getAll());
    }

    // Buscar por ID
    @GetMapping(path = "buscar/{idVenta}")
    public ResponseEntity<ResponseVenta> buscarPorId(
            @PathVariable String idVenta) {

        return ResponseEntity.ok(businessVenta.getById(idVenta));
    }

    // Buscar por estado de pago
    @GetMapping(path = "buscar/estado")
    public ResponseEntity<List<ResponseVenta>> buscarPorEstado(
            @RequestParam String estadoPago) {

        return ResponseEntity.ok(businessVenta.searchByEstadoPago(estadoPago));
    }

    // Buscar por método de pago
    @GetMapping(path = "buscar/metodo")
    public ResponseEntity<List<ResponseVenta>> buscarPorMetodo(
            @RequestParam String metodoPago) {

        return ResponseEntity.ok(businessVenta.searchByMetodoPago(metodoPago));
    }

    // Buscar por rango de fecha
    @GetMapping(path = "buscar/fecha")
    public ResponseEntity<List<ResponseVenta>> buscarPorFecha(
            @RequestParam Date desde,
            @RequestParam Date hasta) {

        return ResponseEntity.ok(businessVenta.searchByFecha(desde, hasta));
    }

    // Buscar por pedido
    @GetMapping(path = "pedido/{idPedido}")
    public ResponseEntity<List<ResponseVenta>> buscarPorPedido(
            @PathVariable String idPedido) {

        return ResponseEntity.ok(businessVenta.searchByPedido(idPedido));
    }

    // Actualizar
    @PutMapping(path = "actualizar/{idVenta}")
    public ResponseEntity<ResponseVenta> actualizar(
            @PathVariable String idVenta,
            @RequestBody RequestVenta request) {

        return ResponseEntity.ok(businessVenta.update(idVenta, request));
    }

    // Eliminar
    @DeleteMapping(path = "eliminar/{idVenta}")
    public ResponseEntity<String> eliminar(
            @PathVariable String idVenta) {

        businessVenta.delete(idVenta);
        return ResponseEntity.ok("Venta eliminada correctamente.");
    }
}
