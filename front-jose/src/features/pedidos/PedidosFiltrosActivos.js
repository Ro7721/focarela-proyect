import React from 'react';

export default function PedidosFiltrosActivos({ estados, pedidos, filtroEstado, setFiltroEstado, busqueda, setBusqueda }) {
  return <>
    <div className="pedido-resumen-estados">
      {Object.keys(estados).map(estado => <button type="button" key={estado}
        className={`pedido-resumen ${filtroEstado === estado ? 'activo' : ''}`}
        aria-pressed={filtroEstado === estado}
        onClick={() => setFiltroEstado(filtroEstado === estado ? 'todos' : estado)}>
        <span>{estado}</span>
        <strong>{pedidos.filter(pedido => pedido.estado === estado).length}</strong>
      </button>)}
    </div>
    <div className="pedido-filtros">
      <div className="form-field">
        <label htmlFor="buscar-pedido">Buscar pedido</label>
        <input id="buscar-pedido" type="search" placeholder="N° 7, PED-007, cliente o fecha..."
          value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
      </div>
      <div className="form-field">
        <label htmlFor="filtro-estado">Estado</label>
        <select id="filtro-estado" value={filtroEstado} onChange={evento => setFiltroEstado(evento.target.value)}>
          <option value="todos">Todos los estados</option><option>Pendiente</option>
          <option>En cocina</option><option>Listo</option>
        </select>
      </div>
      <button type="button" className="btn-secondary" onClick={() => {
        setBusqueda(''); setFiltroEstado('todos');
      }}>Limpiar filtros</button>
    </div>
  </>;
}
