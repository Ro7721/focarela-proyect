import React from 'react';
import { soles } from './dashboardUtils';

export default function DashboardDetalleProductos({ pedido }) {
  return <div className="order-lines">
    <h3>Productos del pedido</h3>
    {!pedido.detalles?.length ? <p className="dashboard-muted">No hay detalles disponibles.</p>
      : pedido.detalles.map((detalle, indice) => {
        const subtotal = detalle.subtotal ?? (detalle.precioUnitario != null
          ? Number(detalle.precioUnitario) * Number(detalle.cantidad) : null);
        return <div className="order-line" key={detalle.idDetalle || detalle.idDetallePedido || `${pedido.idPedido}-${indice}`}>
          <div className="order-line-product"><span className="order-quantity">{detalle.cantidad}×</span>
            <span>{detalle.productoNombre || detalle.nombreProducto || detalle.nombre || 'Producto'}</span>
          </div><strong>{soles(subtotal)}</strong>
        </div>;
      })}
  </div>;
}
