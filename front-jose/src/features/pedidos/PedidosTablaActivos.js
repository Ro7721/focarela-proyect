import React from 'react';
import { normalizar, formatoOrden, formatoFecha, soles } from './pedidoUtils';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';

export default function PedidosTablaActivos({ pedidos, estados, nombreCliente, pedidoOcupado,
  cargando, error, puedeRegistrar, avanzarEstado, verComprobante }) {
  return <div className="table-scroll" role="region" aria-label="Tabla de pedidos activos" tabIndex={0}>
    <DataTable className="pedidos-table">
      <thead><tr><th scope="col">PEDIDO</th><th scope="col">CLIENTE / REFERENCIA</th>
        <th scope="col">ESTADO</th><th scope="col">PRODUCTOS</th><th scope="col">TOTAL</th>
        <th scope="col">ACCIONES</th></tr></thead>
      <tbody>{pedidos.map(pedido => <tr key={pedido.idPedido}>
        <td><strong className="pedido-id">{formatoOrden(pedido.numOrden)}</strong>
          <div className="info-extra">{formatoFecha(pedido.fecha)}</div></td>
        <td><strong>{nombreCliente(pedido)}</strong>
          <div className="info-extra">{pedido.tipoEntrega || 'Sin especificar'}</div>
          <div className="pedido-referencia">{pedido.referencia || 'Sin referencia'}</div></td>
        <td><StatusBadge className={`estado-pill estado-${normalizar(pedido.estado).replace(/\s+/g, '-')}`}>
          <span className="dot" aria-hidden="true" />{pedido.estado}
        </StatusBadge></td>
        <td><div className="pedido-detalles">{(pedido.detalles || []).map((detalle, indice) =>
          <div key={detalle.idDetalle || `${pedido.idPedido}-${indice}`}>
            <strong>{detalle.cantidad} ×</strong>{' '}
            {detalle.productoNombre || detalle.nombreProducto || detalle.nombre || 'Producto'}
          </div>)}</div></td>
        <td><strong className="pedido-total-tabla">{soles(pedido.total)}</strong></td>
        <td><div className="action-buttons">
          <Button type="button" className="btn-action accion-btn"
            disabled={pedidoOcupado !== null || cargando || Boolean(error) || !pedido.idCliente || !pedido.idUsuario}
            onClick={() => avanzarEstado(pedido)}>
            {pedidoOcupado === pedido.idPedido ? 'Procesando...' : estados[pedido.estado]?.accion}
          </Button>
          {puedeRegistrar && <Button type="button" className="btn-action btn-ticket"
            disabled={pedidoOcupado !== null} onClick={() => verComprobante(pedido)}>Ver comprobante</Button>}
        </div></td>
      </tr>)}</tbody>
    </DataTable>
  </div>;
}
