import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './Reportes.css';
import { listarVentas } from '../../api/venta/apiventa';
import { listarGastos } from '../../api/gasto/apigasto';

const hoy = new Date();
const fechaLocal = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
const soles = n => `S/ ${Number(n || 0).toFixed(2)}`;

function Reportes() {
  const [desde, setDesde] = useState(fechaLocal(inicioMes));
  const [hasta, setHasta] = useState(fechaLocal(hoy));
  const [ventas, setVentas] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const actualizar = useCallback(async (event) => {
    event?.preventDefault(); setError('');
    if (!desde || !hasta || desde > hasta) { setError('Selecciona un rango de fechas válido.'); return; }
    setCargando(true);
    try {
      const [ventasData, gastosData] = await Promise.all([listarVentas(), listarGastos()]);
      setVentas(Array.isArray(ventasData) ? ventasData : []);
      setGastos(Array.isArray(gastosData) ? gastosData : []);
    } catch (e) { setError(e.message || 'No se pudo consultar el reporte.'); setVentas([]); setGastos([]); }
    finally { setCargando(false); }
  }, [desde, hasta]);
  useEffect(() => { actualizar(); }, [actualizar]);

  const ventasPeriodo = useMemo(() => ventas.filter(v => v.fechaVenta >= desde && v.fechaVenta <= hasta && String(v.estadoPago || '').toUpperCase() === 'PAGADO'), [ventas, desde, hasta]);
  const gastosPeriodo = useMemo(() => gastos.filter(g => g.fecha >= desde && g.fecha <= hasta), [gastos, desde, hasta]);
  const ingresos = ventasPeriodo.reduce((sum, v) => sum + Number(v.total || 0), 0);
  const egresos = gastosPeriodo.reduce((sum, g) => sum + Number(g.monto || 0), 0);
  const grupos = useMemo(() => {
    const map = new Map();
    ventasPeriodo.forEach(v => { const key = String(v.fechaVenta).slice(0, 7); map.set(key, { periodo: key, ingresos: (map.get(key)?.ingresos || 0) + Number(v.total || 0), gastos: map.get(key)?.gastos || 0 }); });
    gastosPeriodo.forEach(g => { const key = String(g.fecha).slice(0, 7); map.set(key, { periodo: key, ingresos: map.get(key)?.ingresos || 0, gastos: (map.get(key)?.gastos || 0) + Number(g.monto || 0) }); });
    return [...map.values()].sort((a, b) => a.periodo.localeCompare(b.periodo));
  }, [ventasPeriodo, gastosPeriodo]);

  function exportarCSV() {
    const rows = [['Periodo', 'Ingresos', 'Gastos'], ...grupos.map(g => [g.periodo, g.ingresos.toFixed(2), g.gastos.toFixed(2)])];
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `reporte_${desde}_${hasta}.csv`; link.click(); URL.revokeObjectURL(url);
  }

  return <main className="reportes-page">
    <header className="page-heading"><div><p className="eyebrow">ANÁLISIS</p><h1>Reportes</h1><p>Ingresos de ventas pagadas y gastos registrados en el periodo.</p></div></header>
    <form className="reportes-card filtros-row" onSubmit={actualizar}><label>Desde<input type="date" value={desde} max={hasta || undefined} onChange={e => setDesde(e.target.value)} required /></label><label>Hasta<input type="date" value={hasta} min={desde || undefined} onChange={e => setHasta(e.target.value)} required /></label><button className="actualizar-btn" disabled={cargando}>{cargando ? 'Consultando…' : 'Actualizar'}</button></form>
    {error && <p className="form-alert" role="alert">{error}</p>}
    <section className="reportes-stats"><article className="reportes-stat-card"><p className="reportes-stat-label">Ingresos pagados</p><p className="reportes-stat-value verde">{soles(ingresos)}</p></article><article className="reportes-stat-card"><p className="reportes-stat-label">Gastos</p><p className="reportes-stat-value rojo">{soles(egresos)}</p></article><article className="reportes-stat-card"><p className="reportes-stat-label">Resultado neto</p><p className={`reportes-stat-value ${ingresos - egresos >= 0 ? 'verde' : 'rojo'}`}>{soles(ingresos - egresos)}</p></article></section>
    <section className="reportes-card"><div className="grafico-top"><div><h2>Ingresos y gastos por mes</h2><p>{ventasPeriodo.length} ventas pagadas · {gastosPeriodo.length} gastos</p></div><button className="exportar-btn" type="button" onClick={exportarCSV} disabled={!grupos.length}>Exportar CSV</button></div>{grupos.length ? <ResponsiveContainer width="100%" height={300}><BarChart data={grupos}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="periodo" /><YAxis /><Tooltip formatter={value => soles(value)} /><Legend /><Bar dataKey="ingresos" fill="#16875b" name="Ingresos" radius={[5, 5, 0, 0]} /><Bar dataKey="gastos" fill="#ce4c42" name="Gastos" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer> : <p>No hay movimientos para el periodo seleccionado.</p>}</section>
  </main>;
}
export default Reportes;
