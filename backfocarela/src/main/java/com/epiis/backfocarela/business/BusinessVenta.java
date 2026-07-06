package com.epiis.backfocarela.business;

import java.sql.Date;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.dto.response.ResponseVenta;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.VentaRepo;

@Service
public class BusinessVenta {
    private final VentaRepo ventaRepo;
    private final PedidoRepo pedidoRepo;

    public BusinessVenta(VentaRepo ventaRepo, PedidoRepo pedidoRepo) {
        this.ventaRepo = ventaRepo;
        this.pedidoRepo = pedidoRepo;
    }

    private ResponseVenta mapVenta(Venta venta) {
        ResponseVenta response = new ResponseVenta();
        response.success();
        response.setIdVenta(venta.getIdVenta());
        response.setIdPedido(venta.getPedido().getIdPedido());
        response.setFechaVenta(venta.getFechaVenta());
        response.setTotal(venta.getTotal());
        response.setMetodoPago(venta.getMetodoPago());
        response.setEstadoPago(venta.getEstadoPago());
        return response;
    }

    // INSERTAR
    public ResponseVenta insert(RequestVenta request) {
        Pedido pedido = pedidoRepo.findById(request.getIdPedido()).orElse(null);
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        Venta venta = new Venta();
        venta.setIdVenta(UUID.randomUUID().toString());
        venta.setPedido(pedido);
        venta.setFechaVenta(request.getFechaVenta());
        venta.setTotal(request.getTotal());
        venta.setMetodoPago(request.getMetodoPago());
        venta.setEstadoPago(request.getEstadoPago());

        ventaRepo.save(venta);

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta registrada correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseVenta> getAll() {
        return ventaRepo.findAll()
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseVenta getById(String id) {
        Venta venta = ventaRepo.findById(id).orElse(null);
        if (venta == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }
        return mapVenta(venta);
    }

    // BUSCAR POR ESTADO DE PAGO
    public List<ResponseVenta> searchByEstadoPago(String estadoPago) {
        return ventaRepo.findByEstadoPago(estadoPago)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR MÉTODO DE PAGO
    public List<ResponseVenta> searchByMetodoPago(String metodoPago) {
        return ventaRepo.findByMetodoPagoContainingIgnoreCase(metodoPago)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR RANGO DE FECHA
    public List<ResponseVenta> searchByFecha(Date desde, Date hasta) {
        return ventaRepo.findByFechaVentaBetween(desde, hasta)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR PEDIDO
    public List<ResponseVenta> searchByPedido(String idPedido) {
        return ventaRepo.findByPedido_IdPedido(idPedido)
                .stream()
                .map(this::mapVenta)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseVenta update(String id, RequestVenta request) {
        Venta venta = ventaRepo.findById(id).orElse(null);
        if (venta == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        Pedido pedido = pedidoRepo.findById(request.getIdPedido()).orElse(null);
        if (pedido == null) {
            ResponseVenta response = new ResponseVenta();
            response.error();
            response.addMessage("El pedido no existe.");
            return response;
        }

        venta.setPedido(pedido);
        venta.setFechaVenta(request.getFechaVenta());
        venta.setTotal(request.getTotal());
        venta.setMetodoPago(request.getMetodoPago());
        venta.setEstadoPago(request.getEstadoPago());

        ventaRepo.save(venta);

        ResponseVenta response = mapVenta(venta);
        response.addMessage("Venta actualizada correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        Venta venta = ventaRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Venta no encontrada."));
        ventaRepo.delete(venta);
    }
}
