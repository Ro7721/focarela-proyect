import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './Dashboard.css';
import Topbar from '../../components/Topbar';
import { listarPedidos } from '../../api/pedido/apipedido';
import { listarClientes } from '../../api/cliente/apicliente';
import { listarVentas } from '../../api/venta/apiventa';
import { useAuth } from '../../context/AuthContext';
import { mostrarNumeroPedido } from '../../utils/numeroPedido';

const soles = valor => `S/ ${Number(valor || 0).toFixed(2)}`;
const fechaValida = value => value ? new Date(value) : null;
const esHoy = value => { const fecha = fechaValida(value); return fecha && !Number.isNaN(fecha.getTime()) && fecha.toDateString() === new Date().toDateString(); };
const detalleTexto = pedido => (pedido.detalles || []).map(d => `${d.cantidad}× ${d.productoNombre || d.nombre || 'Producto'}`).join(', ');

function Dashboard() {
  const [pedidos, setPedidos] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [ventas, setVentas] = useState([]);
  const [error, setError] = useState('');
  const { usuario } = useAuth();
  const rol = String(usuario?.rol || '').toUpperCase().replace(/^ROLE_/, '');
  const puedeVerVentas = ['ADMIN', 'ADMINISTRADOR', 'AMIN', 'CAJERO'].includes(rol);

  const cargar = useCallback(async () => {
    setCargando(true); setError('');
    try {
      const [backend, clientes] = await Promise.all([listarPedidos(), listarClientes()]);
      const nombres = Object.fromEntries((clientes || []).map(c => [c.idCliente, c.nombre]));
      setPedidos((backend || []).map(p => ({ ...p, cliente: nombres[p.idCliente] || p.clienteNombre || 'Cliente' }))
        .sort((a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0)));
    } catch (e) { setError(e.message || 'No se pudo cargar el resumen operativo.'); setPedidos([]); }
    finally { setCargando(false); }
    if (puedeVerVentas) {
      try { setVentas(await listarVentas()); }
      catch (e) { setVentas([]); setError(actual => actual || e.message || 'No se pudieron cargar las ventas.'); }
    } else setVentas([]);
  }, [puedeVerVentas]);

  useEffect(() => {
    cargar();
    window.addEventListener('focarela:pedidos-actualizados', cargar);
    return () => window.removeEventListener('focarela:pedidos-actualizados', cargar);
  }, [cargar]);

  const activos = useMemo(() => pedidos.filter(p => !['entregado', 'cancelado'].includes(String(p.estado || '').toLowerCase())), [pedidos]);
  const pedidosHoy = pedidos.filter(p => esHoy(p.fecha));
  const entregadosHoy = pedidosHoy.filter(p => String(p.estado || '').toLowerCase() === 'entregado');
  const ventasPagadasHoy = ventas.filter(v => String(v.estadoPago || '').toUpperCase() === 'PAGADO' && esHoy(v.fechaVenta));
  const ventasHoy = ventasPagadasHoy.reduce((sum, venta) => sum + Number(venta.total || 0), 0);
  const ventasPorHora = Array.from({ length: 12 }, (_, index) => {
    const hora = index + 10;
    return { hora: `${String(hora).padStart(2, '0')}:00`, ventas: ventasPagadasHoy.filter(v => { const fecha = fechaValida(v.fechaVenta); return fecha && fecha.getHours() === hora; }).reduce((sum, venta) => sum + Number(venta.total || 0), 0) };
  });
  const tarjetas = [
    { icono: 'S/', valor: puedeVerVentas ? soles(ventasHoy) : String(pedidosHoy.length), etiqueta: puedeVerVentas ? 'Ingresos de hoy' : 'Pedidos de hoy', nota: puedeVerVentas ? `${ventasPagadasHoy.length} ventas pagadas` : 'Actividad registrada', color: 'orange' },
    { icono: '◷', valor: String(activos.length), etiqueta: 'Pedidos activos', nota: 'Pendientes de completar', color: 'blue' },
    { icono: '✓', valor: String(entregadosHoy.length), etiqueta: 'Entregados hoy', nota: 'Pedidos completados', color: 'green' },
    { icono: '▤', valor: String(pedidosHoy.length), etiqueta: 'Pedidos recibidos hoy', nota: `${pedidos.length} en total`, color: 'purple' },
  ];

  return <main className="main-content dashboard-main">
    <Topbar titulo="Dashboard" usuario={usuario} rol={rol} />
    <div className="dashboard-heading"><div><p className="dashboard-eyebrow">RESUMEN OPERATIVO · {new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h2>Hola, {usuario?.nombre || 'equipo'}</h2><p>Estado de pedidos e ingresos de tu negocio en tiempo real.</p></div><button className="dashboard-refresh" type="button" onClick={cargar} disabled={cargando}>{cargando ? 'Actualizando…' : '↻ Actualizar'}</button></div>
    {error && <div className="dashboard-error" role="alert">{error}</div>}
    <section className="dashboard-stats">{tarjetas.map(card => <article className="dashboard-stat" key={card.etiqueta}><span className={`dashboard-stat-icon ${card.color}`}>{card.icono}</span><div><span className="dashboard-stat-value">{cargando ? '—' : card.valor}</span><strong>{card.etiqueta}</strong><small>{card.nota}</small></div></article>)}</section>
    <section className="dashboard-content-grid">
      <article className="dashboard-card dashboard-chart"><header><div><h3>{puedeVerVentas ? 'Ingresos por hora' : 'Actividad de pedidos'}</h3><p>{puedeVerVentas ? 'Ventas pagadas durante el día de hoy' : 'Resumen de los pedidos recibidos hoy'}</p></div><span className="dashboard-date-chip">Hoy</span></header>
        {puedeVerVentas ? <ResponsiveContainer width="100%" height={250}><BarChart data={ventasPorHora} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}><CartesianGrid stroke="#f1ece7" vertical={false} /><XAxis dataKey="hora" tick={{ fontSize: 11, fill: '#827a73' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 11, fill: '#827a73' }} axisLine={false} tickLine={false} tickFormatter={v => `S/${v}`} /><Tooltip formatter={v => soles(v)} /><Bar dataKey="ventas" name="Ingresos" fill="#d44f32" radius={[6, 6, 0, 0]} maxBarSize={34} /></BarChart></ResponsiveContainer> : <div className="dashboard-activity-summary"><strong>{pedidosHoy.length}</strong><span>pedidos recibidos hoy</span><small>{activos.length} todavía requieren atención</small></div>}
      </article>
      <article className="dashboard-card"><header><div><h3>Atención pendiente</h3><p>Pedidos que siguen en preparación o entrega</p></div><span className="dashboard-count">{activos.length}</span></header>
        {cargando ? <p className="dashboard-muted">Cargando pedidos…</p> : activos.length === 0 ? <div className="dashboard-empty"><span>✓</span><strong>Todo al día</strong><p>No hay pedidos pendientes.</p></div> : <div className="dashboard-active-list">{activos.slice(0, 5).map(p => <button className="dashboard-active-order" type="button" key={p.idPedido} onClick={() => setSeleccionado(p)}><div><strong>{mostrarNumeroPedido(p.numeroPedido)}</strong><span>{p.cliente} · {detalleTexto(p) || 'Sin detalle'}</span></div><div className="dashboard-order-side"><b>{soles(p.total)}</b><span className="dashboard-status">{p.estado || 'Pendiente'}</span></div></button>)}</div>}
      </article>
    </section>
    <section className="dashboard-card dashboard-recent"><header><div><h3>Últimos pedidos</h3><p>Seguimiento reciente de clientes y estados</p></div></header><div className="dashboard-table-scroll"><table><thead><tr><th>NÚMERO</th><th>CLIENTE</th><th>FECHA</th><th>TOTAL</th><th>ESTADO</th></tr></thead><tbody>{cargando ? <tr><td colSpan="5">Cargando pedidos…</td></tr> : pedidos.length === 0 ? <tr><td colSpan="5">Todavía no hay pedidos para mostrar.</td></tr> : pedidos.slice(0, 8).map(p => <tr key={p.idPedido} onClick={() => setSeleccionado(p)}><td><strong>{mostrarNumeroPedido(p.numeroPedido)}</strong></td><td>{p.cliente}</td><td>{fechaValida(p.fecha)?.toLocaleString('es-PE') || '—'}</td><td>{soles(p.total)}</td><td><span className="dashboard-status">{p.estado || 'Pendiente'}</span></td></tr>)}</tbody></table></div></section>
    {seleccionado && <div className="dashboard-modal-backdrop" onMouseDown={() => setSeleccionado(null)}><section className="dashboard-order-modal" role="dialog" aria-modal="true" aria-labelledby="dashboard-order-title" onMouseDown={e => e.stopPropagation()}><div className="dashboard-modal-heading"><div><span className="dashboard-eyebrow">DETALLE DEL PEDIDO</span><h2 id="dashboard-order-title">{mostrarNumeroPedido(seleccionado.numeroPedido)}</h2><p>{fechaValida(seleccionado.fecha)?.toLocaleString('es-PE') || 'Fecha no disponible'}</p></div><button type="button" aria-label="Cerrar detalle" onClick={() => setSeleccionado(null)}>×</button></div><div className="dashboard-customer-grid"><div><small>Cliente</small><strong>{seleccionado.cliente}</strong></div><div><small>Estado</small><strong>{seleccionado.estado || 'Pendiente'}</strong></div><div><small>Entrega</small><strong>{seleccionado.tipoEntrega || 'No especificada'}</strong></div><div><small>Pago</small><strong>{seleccionado.metodoPago || 'No registrado'}</strong></div></div>{seleccionado.direccion && <p className="dashboard-address"><b>Dirección:</b> {seleccionado.direccion}{seleccionado.referencia ? ` · ${seleccionado.referencia}` : ''}</p>}<div className="dashboard-lines">{(seleccionado.detalles || []).map((d, i) => <div key={`${d.idProducto || i}-${i}`}><span>{d.cantidad}× {d.productoNombre || 'Producto'}</span><strong>{soles(d.subtotal || Number(d.precioUnitario || 0) * d.cantidad)}</strong></div>)}</div><div className="dashboard-total"><span>Total</span><strong>{soles(seleccionado.total)}</strong></div></section></div>}
  </main>;
}

export default Dashboard;
