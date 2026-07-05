package com.epiis.backfocarela.business;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestDetalleVenta;
import com.epiis.backfocarela.dto.response.ResponseDetalleVenta;
import com.epiis.backfocarela.model.DetalleVenta;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.DetalleVentaRepo;
import com.epiis.backfocarela.repository.ProductoRepo;
import com.epiis.backfocarela.repository.VentaRepo;

@Service
public class BusinessDetalleVenta {
    private final DetalleVentaRepo detalleVentaRepo;
    private final VentaRepo ventaRepo;
    private final ProductoRepo productoRepo;

    public BusinessDetalleVenta(DetalleVentaRepo detalleVentaRepo,
            VentaRepo ventaRepo, ProductoRepo productoRepo) {
        this.detalleVentaRepo = detalleVentaRepo;
        this.ventaRepo = ventaRepo;
        this.productoRepo = productoRepo;
    }

    private ResponseDetalleVenta mapDetalleVenta(DetalleVenta detalle) {
        ResponseDetalleVenta response = new ResponseDetalleVenta();
        response.success();
        response.setIdDetalleVenta(detalle.getIdDetalleVenta());
        response.setIdVenta(detalle.getVenta().getIdVenta());
        response.setIdProducto(detalle.getProducto().getIdProducto());
        response.setProductoNombre(detalle.getProducto().getNombre());
        response.setCantidad(detalle.getCantidad());
        response.setPrecioUnitario(detalle.getPrecioUnitario());
        response.setSubtotal(detalle.getSubtotal());
        return response;
    }

    // INSERTAR
    public ResponseDetalleVenta insert(RequestDetalleVenta request) {
        Venta venta = ventaRepo.findById(request.getIdVenta()).orElse(null);
        if (venta == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        Producto producto = productoRepo.findById(request.getIdProducto()).orElse(null);
        if (producto == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("El producto no existe.");
            return response;
        }

        DetalleVenta detalle = new DetalleVenta();
        detalle.setIdDetalleVenta(UUID.randomUUID().toString());
        detalle.setVenta(venta);
        detalle.setProducto(producto);
        detalle.setCantidad(request.getCantidad());
        detalle.setPrecioUnitario(request.getPrecioUnitario());
        detalle.setSubtotal(request.getSubtotal());

        detalleVentaRepo.save(detalle);

        ResponseDetalleVenta response = mapDetalleVenta(detalle);
        response.addMessage("Detalle de venta registrado correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseDetalleVenta> getAll() {
        return detalleVentaRepo.findAll()
                .stream()
                .map(this::mapDetalleVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseDetalleVenta getById(String id) {
        DetalleVenta detalle = detalleVentaRepo.findById(id).orElse(null);
        if (detalle == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("El detalle de venta no existe.");
            return response;
        }
        return mapDetalleVenta(detalle);
    }

    // BUSCAR POR VENTA
    public List<ResponseDetalleVenta> searchByVenta(String idVenta) {
        return detalleVentaRepo.findByVenta_IdVenta(idVenta)
                .stream()
                .map(this::mapDetalleVenta)
                .collect(Collectors.toList());
    }

    // BUSCAR POR PRODUCTO
    public List<ResponseDetalleVenta> searchByProducto(String idProducto) {
        return detalleVentaRepo.findByProducto_IdProducto(idProducto)
                .stream()
                .map(this::mapDetalleVenta)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseDetalleVenta update(String id, RequestDetalleVenta request) {
        DetalleVenta detalle = detalleVentaRepo.findById(id).orElse(null);
        if (detalle == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("El detalle de venta no existe.");
            return response;
        }

        Venta venta = ventaRepo.findById(request.getIdVenta()).orElse(null);
        if (venta == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("La venta no existe.");
            return response;
        }

        Producto producto = productoRepo.findById(request.getIdProducto()).orElse(null);
        if (producto == null) {
            ResponseDetalleVenta response = new ResponseDetalleVenta();
            response.error();
            response.addMessage("El producto no existe.");
            return response;
        }

        detalle.setVenta(venta);
        detalle.setProducto(producto);
        detalle.setCantidad(request.getCantidad());
        detalle.setPrecioUnitario(request.getPrecioUnitario());
        detalle.setSubtotal(request.getSubtotal());

        detalleVentaRepo.save(detalle);

        ResponseDetalleVenta response = mapDetalleVenta(detalle);
        response.addMessage("Detalle de venta actualizado correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        DetalleVenta detalle = detalleVentaRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Detalle de venta no encontrado."));
        detalleVentaRepo.delete(detalle);
    }
}
