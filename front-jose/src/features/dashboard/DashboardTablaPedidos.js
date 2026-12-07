import React from 'react';
import { Icono, EstadoPedido } from './DashboardComponentes';
import { formatoOrden, formatoFecha, soles } from './dashboardUtils';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';

export default function DashboardTablaPedidos({ pedidos, setSeleccionado }) {
  return <div className="table-scroll" role="region" aria-label="Historial de pedidos" tabIndex={0}>
    <DataTable className="pedidos-table">
      <thead><tr><th scope="col">PEDIDO</th><th scope="col">CLIENTE</th>
        <th scope="col">FECHA</th><th scope="col">TOTAL</th><th scope="col">ESTADO</th>
        <th scope="col">ACCIÓN</th></tr></thead>
      <tbody>{pedidos.map(pedido => <tr key={pedido.idPedido}>
        <td><strong className="pedido-id">{formatoOrden(pedido.numOrden)}</strong>
          <small className="table-secondary">{pedido.tipoEntrega || 'Sin tipo de atención'}</small></td>
        <td><strong className="table-client">{pedido.cliente}</strong>
          <small className="table-secondary">{pedido.referencia || pedido.nota || 'Sin referencia'}</small></td>
        <td className="table-date">{formatoFecha(pedido.fecha)}</td>
        <td className="table-total">{soles(pedido.total)}</td>
        <td><EstadoPedido estado={pedido.estado} /></td>
        <td><Button type="button" className="dashboard-view-button" onClick={() => setSeleccionado(pedido)}
          aria-label={`Ver detalle de ${formatoOrden(pedido.numOrden)}`}>
          <Icono nombre="ver" size={17} /> Ver detalle
        </Button></td>
      </tr>)}</tbody>
    </DataTable>
  </div>;
}
