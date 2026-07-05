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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.epiis.backfocarela.business.BusinessCategoriaGasto;
import com.epiis.backfocarela.dto.request.RequestCategoriaGasto;
import com.epiis.backfocarela.dto.response.ResponseCategoriaGasto;

@RestController
@RequestMapping(path = "categoria-gasto")
public class CategoriaGastoController {
    private final BusinessCategoriaGasto businessCategoriaGasto;

    public CategoriaGastoController(BusinessCategoriaGasto businessCategoriaGasto) {
        this.businessCategoriaGasto = businessCategoriaGasto;
    }

    // Crear
    @PostMapping(path = "insertar")
    public ResponseEntity<ResponseCategoriaGasto> insertar(
            @RequestBody RequestCategoriaGasto request) {

        return ResponseEntity.ok(businessCategoriaGasto.insert(request));
    }

    // Listar todos
    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseCategoriaGasto>> listar() {

        return ResponseEntity.ok(businessCategoriaGasto.getAll());
    }

    // Buscar por ID
    @GetMapping(path = "buscar/{idCategoriaGasto}")
    public ResponseEntity<ResponseCategoriaGasto> buscarPorId(
            @PathVariable String idCategoriaGasto) {

        return ResponseEntity.ok(businessCategoriaGasto.getById(idCategoriaGasto));
    }

    // Buscar por nombre
    @GetMapping(path = "buscar")
    public ResponseEntity<List<ResponseCategoriaGasto>> buscarPorNombre(
            @RequestParam String nombre) {

        return ResponseEntity.ok(businessCategoriaGasto.searchByNombre(nombre));
    }

    // Actualizar
    @PutMapping(path = "actualizar/{idCategoriaGasto}")
    public ResponseEntity<ResponseCategoriaGasto> actualizar(
            @PathVariable String idCategoriaGasto,
            @RequestBody RequestCategoriaGasto request) {

        return ResponseEntity.ok(businessCategoriaGasto.update(idCategoriaGasto, request));
    }

    // Eliminar
    @DeleteMapping(path = "eliminar/{idCategoriaGasto}")
    public ResponseEntity<String> eliminar(
            @PathVariable String idCategoriaGasto) {

        businessCategoriaGasto.delete(idCategoriaGasto);
        return ResponseEntity.ok("Categoría de gasto eliminada correctamente.");
    }
}
