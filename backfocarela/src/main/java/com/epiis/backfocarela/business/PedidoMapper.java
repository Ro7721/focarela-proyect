package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.response.ResponseDetallePedido;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;

@Service
public class PedidoMapper {
    private final PedidoRepo pedidoRepo;
    private final DetallePedidoRepo detallePedidoRepo;

    public PedidoMapper(PedidoRepo pedidoRepo, DetallePedidoRepo detallePedidoRepo) {
        this.pedidoRepo = pedidoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
    }

    public List<ResponsePedido> listarTodos() {
        List<Pedido> pedidos = pedidoRepo.findAllWithCliente();
        if (pedidos.isEmpty()) return List.of();

        List<String> ids = pedidos.stream().map(Pedido::getIdPedido).toList();
        Map<String, List<DetallePedido>> detallesPorPedido = detallePedidoRepo
                .findAllWithProductoByPedidoIds(ids).stream()
                .collect(Collectors.groupingBy(detalle -> detalle.getPedido().getIdPedido()));

        return pedidos.stream()
                .map(pedido -> map(pedido, detallesPorPedido.getOrDefault(pedido.getIdPedido(), List.of())))
                .collect(Collectors.toList());
    }

    public ResponsePedido map(Pedido pedido) {
        return map(pedido, detallePedidoRepo.findByPedido_IdPedido(pedido.getIdPedido()));
    }

    private ResponsePedido map(Pedido pedido, List<DetallePedido> detallesPedido) {
        ResponsePedido response = new ResponsePedido();
        response.success();
        response.setIdPedido(pedido.getIdPedido());
        response.setIdCliente(pedido.getCliente() == null ? null : pedido.getCliente().getIdCliente());
        response.setIdUsuario(pedido.getUsuario() == null ? null : pedido.getUsuario().getIdUsuario());
        response.setFecha(pedido.getFecha());
        response.setEstado(pedido.getEstado());
        response.setTipoEntrega(pedido.getTipoEntrega());
        response.setMetodoPago(pedido.getMetodoPago());
        response.setReferencia(pedido.getReferencia());
        response.setNumOrden(pedido.getNumOrden());

        List<ResponseDetallePedido> detalles = detallesPedido.stream()
                .map(this::mapDetalle).collect(Collectors.toList());
        response.setDetalles(detalles);
        response.setTotal(detalles.stream().map(ResponseDetallePedido::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        return response;
    }

    private ResponseDetallePedido mapDetalle(DetallePedido detalle) {
        ResponseDetallePedido response = new ResponseDetallePedido();
        BigDecimal precioUnitario = detalle.getPrecioUnitario() == null
                ? BigDecimal.ZERO : detalle.getPrecioUnitario();
        response.setIdDetalle(detalle.getIdDetalle());
        response.setIdProducto(detalle.getProducto().getIdProducto());
        response.setProductoNombre(detalle.getProducto().getNombre());
        response.setPrecioUnitario(precioUnitario);
        response.setCantidad(detalle.getCantidad());
        response.setSubtotal(precioUnitario.multiply(
                BigDecimal.valueOf(detalle.getCantidad() == null ? 0 : detalle.getCantidad())));
        return response;
    }
}
