package com.epiis.backfocarela.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.epiis.backfocarela.model.Pedido;

public interface PedidoRepo extends JpaRepository<Pedido, String> {

    List<Pedido> findAll();

    List<Pedido> findByEstado(String estado);

    List<Pedido> findByEstadoContainingIgnoreCase(String estado);

    List<Pedido> findByCliente_IdCliente(String idCliente);

    List<Pedido> findByUsuario_IdUsuario(String idUsuario);

    Optional<Pedido> findByIdPedido(String idPedido);

    Optional<Pedido> findByNumeroPedido(Long numeroPedido);

    @Query(value = "SELECT numeroPedido FROM pedido WHERE idPedido = :idPedido", nativeQuery = true)
    Long obtenerNumeroPedido(@Param("idPedido") String idPedido);
}
