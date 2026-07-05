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

import com.epiis.backfocarela.business.BusinessCaja;
import com.epiis.backfocarela.dto.request.RequestCaja;
import com.epiis.backfocarela.dto.response.ResponseCaja;

@RestController
@RequestMapping(path = "caja")
public class CajaController {
    private final BusinessCaja businessCaja;

    public CajaController(BusinessCaja businessCaja) {
        this.businessCaja = businessCaja;
    }

    // Crear
    @PostMapping(path = "insertar")
    public ResponseEntity<ResponseCaja> insertar(
            @RequestBody RequestCaja request) {

        return ResponseEntity.ok(businessCaja.insert(request));
    }

    // Listar todos
    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseCaja>> listar() {

        return ResponseEntity.ok(businessCaja.getAll());
    }

    // Buscar por ID
    @GetMapping(path = "buscar/{idCaja}")
    public ResponseEntity<ResponseCaja> buscarPorId(
            @PathVariable String idCaja) {

        return ResponseEntity.ok(businessCaja.getById(idCaja));
    }

    // Buscar por usuario
    @GetMapping(path = "usuario/{idUsuario}")
    public ResponseEntity<List<ResponseCaja>> buscarPorUsuario(
            @PathVariable String idUsuario) {

        return ResponseEntity.ok(businessCaja.searchByUsuario(idUsuario));
    }

    // Buscar por estado
    @GetMapping(path = "buscar/estado")
    public ResponseEntity<List<ResponseCaja>> buscarPorEstado(
            @RequestParam Boolean estado) {

        return ResponseEntity.ok(businessCaja.searchByEstado(estado));
    }

    // Buscar por rango de fecha
    @GetMapping(path = "buscar/fecha")
    public ResponseEntity<List<ResponseCaja>> buscarPorFecha(
            @RequestParam Date desde,
            @RequestParam Date hasta) {

        return ResponseEntity.ok(businessCaja.searchByFecha(desde, hasta));
    }

    // Actualizar
    @PutMapping(path = "actualizar/{idCaja}")
    public ResponseEntity<ResponseCaja> actualizar(
            @PathVariable String idCaja,
            @RequestBody RequestCaja request) {

        return ResponseEntity.ok(businessCaja.update(idCaja, request));
    }

    // Cerrar caja
    @PutMapping(path = "cerrar/{idCaja}")
    public ResponseEntity<ResponseCaja> cerrar(
            @PathVariable String idCaja) {

        return ResponseEntity.ok(businessCaja.cerrarCaja(idCaja));
    }

    // Eliminar
    @DeleteMapping(path = "eliminar/{idCaja}")
    public ResponseEntity<String> eliminar(
            @PathVariable String idCaja) {

        businessCaja.delete(idCaja);
        return ResponseEntity.ok("Caja eliminada correctamente.");
    }
}
