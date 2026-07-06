package com.epiis.backfocarela.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.DetalleVenta;

public interface DetalleVentaRepo extends JpaRepository<DetalleVenta, String> {
    List<DetalleVenta> findByVenta_IdVenta(String idVenta);

    List<DetalleVenta> findByProducto_IdProducto(String idProducto);
}
