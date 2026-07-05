package com.epiis.backfocarela.repository;

import java.sql.Date;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Gasto;

public interface GastoRepo extends JpaRepository<Gasto, String> {
    List<Gasto> findByCategoriaGasto_IdCategoriaGasto(String idCategoriaGasto);

    List<Gasto> findByDescripcionContainingIgnoreCase(String descripcion);

    List<Gasto> findByFechaBetween(Date desde, Date hasta);
}
