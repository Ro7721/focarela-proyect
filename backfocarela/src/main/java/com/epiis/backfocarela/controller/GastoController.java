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

import com.epiis.backfocarela.business.BusinessGasto;
import com.epiis.backfocarela.dto.request.RequestGasto;
import com.epiis.backfocarela.dto.response.ResponseGasto;

@RestController
@RequestMapping(path = "gasto")
public class GastoController {
    private final BusinessGasto businessGasto;

    public GastoController(BusinessGasto businessGasto) {
        this.businessGasto = businessGasto;
    }

    // Crear
    @PostMapping(path = "insertar")
    public ResponseEntity<ResponseGasto> insertar(
            @RequestBody RequestGasto request) {

        return ResponseEntity.ok(businessGasto.insert(request));
    }

    // Listar todos
    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseGasto>> listar() {

        return ResponseEntity.ok(businessGasto.getAll());
    }

    // Buscar por ID
    @GetMapping(path = "buscar/{idGasto}")
    public ResponseEntity<ResponseGasto> buscarPorId(
            @PathVariable String idGasto) {

        return ResponseEntity.ok(businessGasto.getById(idGasto));
    }

    // Buscar por descripción
    @GetMapping(path = "buscar")
    public ResponseEntity<List<ResponseGasto>> buscarPorDescripcion(
            @RequestParam String descripcion) {

        return ResponseEntity.ok(businessGasto.searchByDescripcion(descripcion));
    }

    // Buscar por categoría
    @GetMapping(path = "categoria/{idCategoriaGasto}")
    public ResponseEntity<List<ResponseGasto>> buscarPorCategoria(
            @PathVariable String idCategoriaGasto) {

        return ResponseEntity.ok(businessGasto.searchByCategoria(idCategoriaGasto));
    }

    // Buscar por rango de fecha
    @GetMapping(path = "buscar/fecha")
    public ResponseEntity<List<ResponseGasto>> buscarPorFecha(
            @RequestParam Date desde,
            @RequestParam Date hasta) {

        return ResponseEntity.ok(businessGasto.searchByFecha(desde, hasta));
    }

    // Actualizar
    @PutMapping(path = "actualizar/{idGasto}")
    public ResponseEntity<ResponseGasto> actualizar(
            @PathVariable String idGasto,
            @RequestBody RequestGasto request) {

        return ResponseEntity.ok(businessGasto.update(idGasto, request));
    }

    // Eliminar
    @DeleteMapping(path = "eliminar/{idGasto}")
    public ResponseEntity<String> eliminar(
            @PathVariable String idGasto) {

        businessGasto.delete(idGasto);
        return ResponseEntity.ok("Gasto eliminado correctamente.");
    }
}
