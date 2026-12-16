package com.epiis.backfocarela.repository;

import java.util.Optional;
import java.util.Collection;
import java.util.List;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.epiis.backfocarela.model.ComprobantePago;

public interface ComprobantePagoRepo extends JpaRepository<ComprobantePago, String> {
    Optional<ComprobantePago> findByVenta_IdVenta(String idVenta);
    @Query("SELECT c.venta.idVenta FROM ComprobantePago c WHERE c.venta.idVenta IN :idsVenta")
    Set<String> findVentaIdsConComprobante(@Param("idsVenta") Collection<String> idsVenta);
}
