package com.epiis.backfocarela.repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Pedido;

public interface PedidoRepo extends JpaRepository<Pedido, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Pedido p WHERE p.idPedido = :idPedido")
    Optional<Pedido> findByIdForPaymentUpdate(@Param("idPedido") String idPedido);

    @Query("SELECT p FROM Pedido p WHERE p.idPedido = :codigo")
    Optional<Pedido> findForPublicTracking(@Param("codigo") String codigo);

    @Query("SELECT p FROM Pedido p WHERE p.numOrden = :numOrden "
            + "AND p.fecha >= :desde AND p.fecha < :hasta AND p.cliente.telefono = :telefono")
    List<Pedido> findForPublicTrackingByOrderAndPhone(
            @Param("numOrden") Integer numOrden,
            @Param("desde") LocalDateTime desde,
            @Param("hasta") LocalDateTime hasta,
            @Param("telefono") String telefono);

    @Query("SELECT p FROM Pedido p LEFT JOIN FETCH p.cliente LEFT JOIN FETCH p.usuario")
    List<Pedido> findAllWithCliente();
	@Modifying
	@Query(value = """
		INSERT INTO correlativo_pedido_diario
			(fecha, ultimoNumero)
		VALUES (:fecha, 1)
		ON DUPLICATE KEY UPDATE
			ultimoNumero = ultimoNumero + 1
		""", nativeQuery = true)
	int incrementarCorrelativoDiario(
			@Param("fecha") LocalDate fecha
	);

	@Query(value = """
		SELECT ultimoNumero
		FROM correlativo_pedido_diario
		WHERE fecha = :fecha
		""", nativeQuery = true)
	Integer obtenerCorrelativoDiario(
			@Param("fecha") LocalDate fecha
	);

}
