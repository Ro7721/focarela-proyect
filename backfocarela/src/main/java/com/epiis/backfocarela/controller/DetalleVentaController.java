package com.epiis.backfocarela.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.epiis.backfocarela.business.BusinessDetalleVenta;
import com.epiis.backfocarela.dto.request.RequestDetalleVenta;
import com.epiis.backfocarela.dto.response.ResponseDetalleVenta;

@RestController
@RequestMapping(path = "detalle-venta")
public class DetalleVentaController {
    private final BusinessDetalleVenta businessDetalleVenta;

    public DetalleVentaController(BusinessDetalleVenta businessDetalleVenta) {
        this.businessDetalleVenta = businessDetalleVenta;
    }

    // Crear
    @PostMapping(path = "insertar")
    public ResponseEntity<ResponseDetalleVenta> insertar(
            @RequestBody RequestDetalleVenta request) {

        return ResponseEntity.ok(businessDetalleVenta.insert(request));
    }

    // Listar todos
    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseDetalleVenta>> listar() {

        return ResponseEntity.ok(businessDetalleVenta.getAll());
    }

    // Buscar por ID
    @GetMapping(path = "buscar/{idDetalleVenta}")
    public ResponseEntity<ResponseDetalleVenta> buscarPorId(
            @PathVariable String idDetalleVenta) {

        return ResponseEntity.ok(businessDetalleVenta.getById(idDetalleVenta));
    }

    // Buscar por venta
    @GetMapping(path = "venta/{idVenta}")
    public ResponseEntity<List<ResponseDetalleVenta>> buscarPorVenta(
            @PathVariable String idVenta) {

        return ResponseEntity.ok(businessDetalleVenta.searchByVenta(idVenta));
    }

    // Buscar por producto
    @GetMapping(path = "producto/{idProducto}")
    public ResponseEntity<List<ResponseDetalleVenta>> buscarPorProducto(
            @PathVariable String idProducto) {

        return ResponseEntity.ok(businessDetalleVenta.searchByProducto(idProducto));
    }

    // Actualizar
    @PutMapping(path = "actualizar/{idDetalleVenta}")
    public ResponseEntity<ResponseDetalleVenta> actualizar(
            @PathVariable String idDetalleVenta,
            @RequestBody RequestDetalleVenta request) {

        return ResponseEntity.ok(businessDetalleVenta.update(idDetalleVenta, request));
    }

    // Eliminar
    @DeleteMapping(path = "eliminar/{idDetalleVenta}")
    public ResponseEntity<String> eliminar(
            @PathVariable String idDetalleVenta) {

        businessDetalleVenta.delete(idDetalleVenta);
        return ResponseEntity.ok("Detalle de venta eliminado correctamente.");
    }

}
