package com.epiis.backfocarela.repository;

import java.sql.Date;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Venta;

public interface VentaRepo extends JpaRepository<Venta, String> {
    List<Venta> findByMetodoPagoContainingIgnoreCase(String metodoPago);

    List<Venta> findByEstadoPago(String estadoPago);

    List<Venta> findByFechaVentaBetween(Date desde, Date hasta);

    List<Venta> findByPedido_IdPedido(String idPedido);

    boolean existsByPedido_IdPedido(String idPedido);
}
