package com.epiis.backfocarela.business;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestCategoriaGasto;
import com.epiis.backfocarela.dto.response.ResponseCategoriaGasto;
import com.epiis.backfocarela.model.CategoriaGasto;
import com.epiis.backfocarela.repository.CategoriaGastoRepo;

@Service
public class BusinessCategoriaGasto {
    private final CategoriaGastoRepo categoriaGastoRepo;

    public BusinessCategoriaGasto(CategoriaGastoRepo categoriaGastoRepo) {
        this.categoriaGastoRepo = categoriaGastoRepo;
    }

    private ResponseCategoriaGasto mapCategoriaGasto(CategoriaGasto categoria) {
        ResponseCategoriaGasto response = new ResponseCategoriaGasto();
        response.success();
        response.setIdCategoriaGasto(categoria.getIdCategoriaGasto());
        response.setNombre(categoria.getNombre());
        response.setDescripcion(categoria.getDescripcion());
        return response;
    }

    // INSERTAR
    public ResponseCategoriaGasto insert(RequestCategoriaGasto request) {
        if (categoriaGastoRepo.existsByNombre(request.getNombre())) {
            ResponseCategoriaGasto response = new ResponseCategoriaGasto();
            response.warning();
            response.addMessage("La categoría de gasto ya existe.");
            return response;
        }

        CategoriaGasto categoria = new CategoriaGasto();
        categoria.setIdCategoriaGasto(UUID.randomUUID().toString());
        categoria.setNombre(request.getNombre());
        categoria.setDescripcion(request.getDescripcion());

        categoriaGastoRepo.save(categoria);

        ResponseCategoriaGasto response = mapCategoriaGasto(categoria);
        response.addMessage("Categoría de gasto registrada correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseCategoriaGasto> getAll() {
        return categoriaGastoRepo.findAll()
                .stream()
                .map(this::mapCategoriaGasto)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseCategoriaGasto getById(String id) {
        CategoriaGasto categoria = categoriaGastoRepo.findById(id).orElse(null);
        if (categoria == null) {
            ResponseCategoriaGasto response = new ResponseCategoriaGasto();
            response.error();
            response.addMessage("La categoría de gasto no existe.");
            return response;
        }
        return mapCategoriaGasto(categoria);
    }

    // BUSCAR POR NOMBRE
    public List<ResponseCategoriaGasto> searchByNombre(String nombre) {
        return categoriaGastoRepo.findByNombreContainingIgnoreCase(nombre)
                .stream()
                .map(this::mapCategoriaGasto)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseCategoriaGasto update(String id, RequestCategoriaGasto request) {
        CategoriaGasto categoria = categoriaGastoRepo.findById(id).orElse(null);
        if (categoria == null) {
            ResponseCategoriaGasto response = new ResponseCategoriaGasto();
            response.error();
            response.addMessage("La categoría de gasto no existe.");
            return response;
        }

        categoria.setNombre(request.getNombre());
        categoria.setDescripcion(request.getDescripcion());

        categoriaGastoRepo.save(categoria);

        ResponseCategoriaGasto response = mapCategoriaGasto(categoria);
        response.addMessage("Categoría de gasto actualizada correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        CategoriaGasto categoria = categoriaGastoRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Categoría de gasto no encontrada."));
        categoriaGastoRepo.delete(categoria);
    }
}
