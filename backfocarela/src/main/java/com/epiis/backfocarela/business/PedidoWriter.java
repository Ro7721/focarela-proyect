package com.epiis.backfocarela.business;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.ProductoRepo;

@Service
public class PedidoWriter {
    private final PedidoRepo pedidoRepo;
    private final ProductoRepo productoRepo;
    private final DetallePedidoRepo detallePedidoRepo;

    public PedidoWriter(PedidoRepo pedidoRepo, ProductoRepo productoRepo, DetallePedidoRepo detallePedidoRepo) {
        this.pedidoRepo = pedidoRepo;
        this.productoRepo = productoRepo;
        this.detallePedidoRepo = detallePedidoRepo;
    }

    public void guardarDetalles(Pedido pedido, List<RequestDetallePedido> detalles) {
        if (detalles == null || detalles.isEmpty()) {
            throw new IllegalArgumentException("El pedido debe incluir al menos un producto.");
        }
        for (RequestDetallePedido item : detalles) {
            if (item == null || item.getIdProducto() == null || item.getIdProducto().isBlank()) {
                throw new IllegalArgumentException("Todos los detalles deben indicar un producto.");
            }
            if (item.getCantidad() == null || item.getCantidad() <= 0) {
                throw new IllegalArgumentException("La cantidad de cada producto debe ser mayor que cero.");
            }
            Producto producto = productoRepo.findById(item.getIdProducto())
                    .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado: " + item.getIdProducto()));
            if (!Boolean.TRUE.equals(producto.getEstado())) {
                throw new IllegalArgumentException("El producto " + producto.getNombre() + " no está disponible.");
            }
            if (producto.getPrecio() == null || producto.getPrecio().signum() < 0) {
                throw new IllegalArgumentException("El producto " + producto.getNombre() + " no tiene un precio válido.");
            }
            DetallePedido detalle = new DetallePedido();
            detalle.setIdDetalle(UUID.randomUUID().toString());
            detalle.setPedido(pedido);
            detalle.setProducto(producto);
            detalle.setCantidad(item.getCantidad());
            // El precio unitario siempre se toma de la base de datos.
            detalle.setPrecioUnitario(producto.getPrecio());
            detallePedidoRepo.save(detalle);
        }
    }

    public Integer generarNumOrden(LocalDate fecha) {
        pedidoRepo.incrementarCorrelativoDiario(fecha);
        Integer numero = pedidoRepo.obtenerCorrelativoDiario(fecha);
        if (numero == null) {
            throw new IllegalStateException("No se pudo generar el número de orden.");
        }
        return numero;
    }

    public void eliminarDetalles(String pedidoId) {
        detallePedidoRepo.deleteByPedido_IdPedido(pedidoId);
    }
}
