import React from 'react';
import { Icono } from './DashboardComponentes';

export default function DashboardPaginacion({ inicio, paginaActual, totalPaginas, setPagina, totalFiltrados }) {
  const porPagina = 8;
  return <footer className="dashboard-pagination">
    <span aria-live="polite">Mostrando {inicio + 1}–{Math.min(inicio + porPagina, totalFiltrados)} de {totalFiltrados} pedidos</span>
    <div className="pagination-controls">
      <button type="button" disabled={paginaActual <= 1} onClick={() => setPagina(paginaActual - 1)} aria-label="Página anterior">
        <Icono nombre="izquierda" size={17} />
      </button>
      <span>Página {paginaActual} de {totalPaginas}</span>
      <button type="button" disabled={paginaActual >= totalPaginas} onClick={() => setPagina(paginaActual + 1)} aria-label="Página siguiente">
        <Icono nombre="derecha" size={17} />
      </button>
    </div>
  </footer>;
}
