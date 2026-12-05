package com.epiis.backfocarela.repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.Pedido;

public interface PedidoRepo extends JpaRepository<Pedido, String> {

    List<Pedido> findAll();

    List<Pedido> findByEstado(String estado);

    List<Pedido> findByEstadoContainingIgnoreCase(String estado);

    List<Pedido> findByCliente_IdCliente(String idCliente);

    List<Pedido> findByUsuario_IdUsuario(String idUsuario);

    Optional<Pedido> findByIdPedido(String idPedido);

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
