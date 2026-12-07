import React from 'react';
import { Icono } from './DashboardComponentes';

export default function DashboardGraficoTitulo() {
  return <div className="card-title-row">
    <div><h3>Ventas de los últimos 7 días</h3><p>Importes de las ventas pagadas.</p></div>
    <div className="chart-icon"><Icono nombre="grafico" /></div>
  </div>;
}
