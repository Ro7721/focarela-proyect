package com.epiis.backfocarela.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.CategoriaGasto;

public interface CategoriaGastoRepo extends JpaRepository<CategoriaGasto, String> {
    List<CategoriaGasto> findByNombreContainingIgnoreCase(String nombre);

    boolean existsByNombre(String nombre);
}
