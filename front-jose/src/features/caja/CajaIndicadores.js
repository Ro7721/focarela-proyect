import React from 'react';
import { soles } from './cajaFormato';

export default function CajaIndicadores({
  cargando,
  ventasCargadas,
  ingresosHoy,
  errorVentas,
  totalGastosHoy,
  esAdmin,
  saldoFinal,
  ventasHoy,
  ticketPromedio,
}) {
  return (
    <section className="caja-stats" aria-label="Indicadores financieros del día" aria-busy={cargando}>
      <article className="caja-stat-card">
        <p className="caja-stat-label">Ingresos de hoy</p>
        <strong className="caja-stat-value verde">{ventasCargadas ? soles(ingresosHoy) : '—'}</strong>
        <span className="caja-stat-sub">{errorVentas ? 'Datos sin actualizar' : 'Ventas pagadas'}</span>
      </article>
      <article className="caja-stat-card">
        <p className="caja-stat-label">Egresos de hoy</p>
        <strong className="caja-stat-value rojo">{soles(totalGastosHoy)}</strong>
        <span className="caja-stat-sub">
          {!esAdmin ? 'Consulta restringida' : totalGastosHoy === null ? 'Datos no disponibles' : 'Gastos registrados'}
        </span>
      </article>
      <article className="caja-stat-card">
        <p className="caja-stat-label">Saldo neto del día</p>
        <strong className={`caja-stat-value ${saldoFinal === null ? '' : saldoFinal < 0 ? 'rojo' : 'verde'}`}>
          {soles(saldoFinal)}
        </strong>
        <span className="caja-stat-sub">Ingresos menos egresos</span>
      </article>
      <article className="caja-stat-card">
        <p className="caja-stat-label">Ventas pagadas</p>
        <strong className="caja-stat-value">{ventasCargadas ? ventasHoy : '—'}</strong>
        <span className="caja-stat-sub">Operaciones del día</span>
      </article>
      <article className="caja-stat-card">
        <p className="caja-stat-label">Ticket promedio</p>
        <strong className="caja-stat-value">{ventasCargadas ? soles(ticketPromedio) : '—'}</strong>
        <span className="caja-stat-sub">Importe promedio por venta</span>
      </article>
    </section>
  );
}
