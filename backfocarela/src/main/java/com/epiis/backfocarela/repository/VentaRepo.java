package com.epiis.backfocarela.repository;

import java.sql.Date;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Venta;

public interface VentaRepo extends JpaRepository<Venta, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Venta v WHERE v.idVenta = :idVenta")
    Optional<Venta> findByIdForPaymentUpdate(@Param("idVenta") String idVenta);

    List<Venta> findByMetodoPagoContainingIgnoreCase(String metodoPago);

    List<Venta> findByEstadoPago(String estadoPago);

    List<Venta> findByFechaVentaBetween(Date desde, Date hasta);

    List<Venta> findByPedido_IdPedido(String idPedido);
}
