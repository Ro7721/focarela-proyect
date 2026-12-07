import React from 'react';
import { EstadoPedido, EstadoVacio } from './DashboardComponentes';
import { detalleTexto, formatoFecha, formatoOrden, soles } from './dashboardUtils';

export default function DashboardPedidosActivos({
  pedidosCargados, cargando, activos, activosVisibles, mostrarTodosActivos,
  setMostrarTodosActivos, seleccionar,
}) {
  return <article className="card pedidos-card">
    <div className="card-title-row"><div>
      <h3>Pedidos activos</h3>
      <p>{pedidosCargados ? `${activos.length} pedidos requieren atención` : 'Consultando pedidos'}</p>
    </div><span className="active-count">{pedidosCargados ? String(activos.length) : '—'}</span></div>
    {!pedidosCargados && cargando ? <EstadoVacio titulo="Cargando pedidos"
      descripcion="Obteniendo los pedidos registrados." icono="reloj"><span className="dashboard-spinner" /></EstadoVacio>
      : !pedidosCargados ? <EstadoVacio titulo="Pedidos no disponibles"
        descripcion="Actualiza los datos para volver a consultar." icono="alerta" />
        : activos.length === 0 ? <EstadoVacio titulo="Todo al día"
          descripcion="No hay pedidos pendientes de atención." icono="check" /> : <>
          <div className="active-order-list">{activosVisibles.map(pedido => <button
            type="button" className="active-order" key={pedido.idPedido}
            onClick={() => seleccionar(pedido)}
            aria-label={`Ver detalle de ${formatoOrden(pedido.numOrden)}, ${pedido.cliente}, ${pedido.estado}`}>
            <div className="active-order-info">
              <strong className="pedido-id">{formatoOrden(pedido.numOrden)}</strong>
              <span className="active-client">{pedido.cliente}</span>
              <span className="active-products" title={detalleTexto(pedido)}>
                {detalleTexto(pedido) || 'Sin detalle disponible'}</span>
              <small>{formatoFecha(pedido.fecha)}</small>
            </div><div className="active-order-status">
              <strong>{soles(pedido.total)}</strong><EstadoPedido estado={pedido.estado} />
            </div>
          </button>)}</div>
          {activos.length > 5 && <button type="button" className="dashboard-text-button"
            onClick={() => setMostrarTodosActivos(anterior => !anterior)}
            aria-expanded={mostrarTodosActivos}>
            {mostrarTodosActivos ? 'Mostrar menos pedidos' : `Ver los ${activos.length} pedidos activos`}
          </button>}
        </>}
  </article>;
}
