package com.epiis.backfocarela.business;

import java.sql.Date;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestGasto;
import com.epiis.backfocarela.dto.response.ResponseGasto;
import com.epiis.backfocarela.model.CategoriaGasto;
import com.epiis.backfocarela.model.Gasto;
import com.epiis.backfocarela.repository.CategoriaGastoRepo;
import com.epiis.backfocarela.repository.GastoRepo;

@Service
public class BusinessGasto {
    private final GastoRepo gastoRepo;
    private final CategoriaGastoRepo categoriaGastoRepo;

    public BusinessGasto(GastoRepo gastoRepo, CategoriaGastoRepo categoriaGastoRepo) {
        this.gastoRepo = gastoRepo;
        this.categoriaGastoRepo = categoriaGastoRepo;
    }

    private ResponseGasto mapGasto(Gasto gasto) {
        ResponseGasto response = new ResponseGasto();
        response.success();
        response.setIdGasto(gasto.getIdGasto());
        response.setIdCategoriaGasto(gasto.getCategoriaGasto().getIdCategoriaGasto());
        response.setCategoriaNombre(gasto.getCategoriaGasto().getNombre());
        response.setMonto(gasto.getMonto());
        response.setFecha(gasto.getFecha());
        response.setDescripcion(gasto.getDescripcion());
        return response;
    }

    // INSERTAR
    public ResponseGasto insert(RequestGasto request) {
        CategoriaGasto categoria = categoriaGastoRepo.findById(request.getIdCategoriaGasto()).orElse(null);
        if (categoria == null) {
            ResponseGasto response = new ResponseGasto();
            response.error();
            response.addMessage("La categoría de gasto no existe.");
            return response;
        }

        Gasto gasto = new Gasto();
        gasto.setIdGasto(UUID.randomUUID().toString());
        gasto.setCategoriaGasto(categoria);
        gasto.setMonto(request.getMonto());
        gasto.setFecha(request.getFecha());
        gasto.setDescripcion(request.getDescripcion());

        gastoRepo.save(gasto);

        ResponseGasto response = mapGasto(gasto);
        response.addMessage("Gasto registrado correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseGasto> getAll() {
        return gastoRepo.findAll()
                .stream()
                .map(this::mapGasto)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseGasto getById(String id) {
        Gasto gasto = gastoRepo.findById(id).orElse(null);
        if (gasto == null) {
            ResponseGasto response = new ResponseGasto();
            response.error();
            response.addMessage("El gasto no existe.");
            return response;
        }
        return mapGasto(gasto);
    }

    // BUSCAR POR CATEGORÍA
    public List<ResponseGasto> searchByCategoria(String idCategoriaGasto) {
        return gastoRepo.findByCategoriaGasto_IdCategoriaGasto(idCategoriaGasto)
                .stream()
                .map(this::mapGasto)
                .collect(Collectors.toList());
    }

    // BUSCAR POR DESCRIPCIÓN
    public List<ResponseGasto> searchByDescripcion(String descripcion) {
        return gastoRepo.findByDescripcionContainingIgnoreCase(descripcion)
                .stream()
                .map(this::mapGasto)
                .collect(Collectors.toList());
    }

    // BUSCAR POR RANGO DE FECHA
    public List<ResponseGasto> searchByFecha(Date desde, Date hasta) {
        return gastoRepo.findByFechaBetween(desde, hasta)
                .stream()
                .map(this::mapGasto)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseGasto update(String id, RequestGasto request) {
        Gasto gasto = gastoRepo.findById(id).orElse(null);
        if (gasto == null) {
            ResponseGasto response = new ResponseGasto();
            response.error();
            response.addMessage("El gasto no existe.");
            return response;
        }

        CategoriaGasto categoria = categoriaGastoRepo.findById(request.getIdCategoriaGasto()).orElse(null);
        if (categoria == null) {
            ResponseGasto response = new ResponseGasto();
            response.error();
            response.addMessage("La categoría de gasto no existe.");
            return response;
        }

        gasto.setCategoriaGasto(categoria);
        gasto.setMonto(request.getMonto());
        gasto.setFecha(request.getFecha());
        gasto.setDescripcion(request.getDescripcion());

        gastoRepo.save(gasto);

        ResponseGasto response = mapGasto(gasto);
        response.addMessage("Gasto actualizado correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        Gasto gasto = gastoRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Gasto no encontrado."));
        gastoRepo.delete(gasto);
    }
}
