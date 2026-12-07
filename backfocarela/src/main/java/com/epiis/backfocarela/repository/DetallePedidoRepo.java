package com.epiis.backfocarela.repository;

import java.util.List;
import java.util.Collection;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.JpaRepository;

import com.epiis.backfocarela.model.DetallePedido;

public interface DetallePedidoRepo extends JpaRepository<DetallePedido, String> {

    List<DetallePedido> findByPedido_IdPedido(String idPedido);

    @Query("SELECT d FROM DetallePedido d JOIN FETCH d.producto WHERE d.pedido.idPedido IN :pedidoIds")
    List<DetallePedido> findAllWithProductoByPedidoIds(@Param("pedidoIds") Collection<String> pedidoIds);

    void deleteByPedido_IdPedido(String idPedido);
}
