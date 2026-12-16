import React from 'react';
import PedidosFiltrosActivos from './PedidosFiltrosActivos';
import PedidosTablaActivos from './PedidosTablaActivos';

export default function PedidosListaActivos({ abierto, cargando, ocupado, actualizar, estados,
  pedidos, filtroEstado, setFiltroEstado, busqueda, setBusqueda, error, visibles,
  puedeRegistrar, nombreCliente, avanzarEstado, iniciarCobro, verComprobante, recuperarComprobante }) {
  if (!abierto) return null;
  return <section className="menu-card" aria-busy={cargando}>
    <div className="card-header-flex"><div>
      <h3>Pedidos y entregas</h3>
      <p className="pedido-descripcion">Prioriza pedidos listos por cobrar y pagados por entregar.</p>
    </div><button type="button" className="btn-refresh" disabled={cargando || ocupado !== null}
      onClick={actualizar}>{cargando ? 'Actualizando...' : '↻ Actualizar lista'}</button></div>
    <PedidosFiltrosActivos estados={estados} pedidos={pedidos} filtroEstado={filtroEstado}
      setFiltroEstado={setFiltroEstado} busqueda={busqueda} setBusqueda={setBusqueda} />
    {error && <div className="pedido-aviso error" role="alert">
      No se pudo actualizar la lista. Los datos mostrados podrían estar desactualizados.{' '}{error}
    </div>}
    {cargando && !pedidos.length ? <div className="pedido-estado-vacio" role="status">
      <span className="pedido-spinner" /><p>Cargando pedidos...</p>
    </div> : visibles.length === 0 ? <div className="pedido-estado-vacio">
      <span className="estado-icono" aria-hidden="true">📋</span>
      <h3>No hay pedidos para mostrar</h3>
      <p>{error ? 'Intenta actualizar la lista nuevamente.'
        : busqueda || filtroEstado !== 'todos' ? 'No hay coincidencias con los filtros.'
          : 'Los nuevos pedidos aparecerán aquí.'}</p>
    </div> : <PedidosTablaActivos pedidos={visibles} estados={estados}
      nombreCliente={nombreCliente} pedidoOcupado={ocupado} cargando={cargando} error={error}
      puedeRegistrar={puedeRegistrar} avanzarEstado={avanzarEstado} iniciarCobro={iniciarCobro}
      verComprobante={verComprobante} recuperarComprobante={recuperarComprobante} />}
    <footer className="pedido-tabla-footer">
      <span>Mostrando {visibles.length} de {pedidos.length} pedidos.</span>
      <span>Actualización automática cada 30 segundos.</span>
    </footer>
  </section>;
}
