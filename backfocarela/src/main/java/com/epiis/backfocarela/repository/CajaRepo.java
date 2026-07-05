package com.epiis.backfocarela.repository;

import java.sql.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Caja;

public interface CajaRepo extends JpaRepository<Caja, String> {
    List<Caja> findByUsuario_IdUsuario(String idUsuario);

    List<Caja> findByEstado(Boolean estado);

    List<Caja> findByFechaBetween(Date desde, Date hasta);

    Optional<Caja> findByFechaAndUsuario_IdUsuario(Date fecha, String idUsuario);
}
