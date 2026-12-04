package com.epiis.backfocarela.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.ComprobantePago;

public interface ComprobantePagoRepo extends JpaRepository<ComprobantePago, String> {
    Optional<ComprobantePago> findByVenta_IdVenta(String idVenta);
}
