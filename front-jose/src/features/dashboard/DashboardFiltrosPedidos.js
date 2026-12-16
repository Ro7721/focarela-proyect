import React from 'react';
import { Icono } from './DashboardComponentes';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function DashboardFiltrosPedidos({ busqueda, setBusqueda, filtroEstado, setFiltroEstado, setPagina, limpiarFiltros }) {
  return <div className="dashboard-filters">
    <div className="dashboard-field">
      <label htmlFor="dashboard-busqueda">Buscar pedido</label>
      <div className="dashboard-search"><Icono nombre="buscar" size={19} />
        <Input id="dashboard-busqueda" type="search" placeholder="N° 7, PED-007, cliente o fecha..."
          value={busqueda} onChange={evento => { setBusqueda(evento.target.value); setPagina(1); }} />
      </div>
    </div>
    <div className="dashboard-field">
      <label htmlFor="dashboard-estado">Estado</label>
      <select id="dashboard-estado" value={filtroEstado}
        onChange={evento => { setFiltroEstado(evento.target.value); setPagina(1); }}>
        <option value="todos">Todos los estados</option><option value="pendiente">Pendiente</option>
        <option value="en cocina">En cocina</option><option value="listo">Listo</option>
        <option value="entregado">Entregado</option><option value="cancelado">Cancelado</option>
      </select>
    </div>
    <Button type="button" className="dashboard-secondary-button" onClick={limpiarFiltros}
      disabled={!busqueda && filtroEstado === 'todos'}>Limpiar filtros</Button>
  </div>;
}
