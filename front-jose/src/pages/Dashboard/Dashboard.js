import React, { useCallback, useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './Dashboard.css';
import Topbar from '../../components/Topbar';
import { listarPedidos } from '../../api/pedido/apipedido';
import { listarClientes } from '../../api/cliente/apicliente';
import { listarVentas } from '../../api/venta/apiventa';
import { useAuth } from '../../context/AuthContext';

const soles = (valor) => `S/ ${Number(valor || 0).toFixed(2)}`;
const detalleTexto = (pedido) => (pedido.detalles || []).map(d => `${d.cantidad}x ${d.productoNombre || d.nombre || 'Producto'}`).join(', ');

function Dashboard() {
  const [pedidos, setPedidos] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [ventas, setVentas] = useState([]);
  const { usuario } = useAuth();
  const puedeVerVentas = ['ADMIN', 'ADMINISTRADOR', 'CAJERO'].includes(String(usuario?.rol || '').toUpperCase());

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [backend, clientes] = await Promise.all([listarPedidos(), listarClientes()]);
      const nombres = Object.fromEntries((clientes || []).map(c => [c.idCliente, c.nombre]));
      const locales = (backend || []).map(p => ({ ...p, cliente: nombres[p.idCliente] || p.clienteNombre || 'Cliente', origen: 'Backend' }));
      setPedidos(locales.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
    } catch {
      setPedidos([]);
    } finally { setCargando(false); }
    if (usuario?.rol?.toUpperCase().includes('ADMIN') || usuario?.rol?.toUpperCase().includes('CAJ')) {
      try { setVentas(await listarVentas()); } catch { setVentas([]); }
    }
  }, [usuario?.rol]);

  useEffect(() => {
    cargar();
    window.addEventListener('focarela:pedidos-actualizados', cargar);
    return () => window.removeEventListener('focarela:pedidos-actualizados', cargar);
  }, [cargar]);

  const hoy = new Date().toDateString();
  const activos = pedidos.filter(p => !['Entregado', 'Cancelado'].includes(p.estado));
  const ventasPagadasHoy = ventas.filter(v => String(v.estadoPago || '').toUpperCase() === 'PAGADO' && new Date(v.fechaVenta).toDateString() === hoy);
  const ventasHoy = ventasPagadasHoy.reduce((s, p) => s + Number(p.total || 0), 0);
  const ventasPorHora = Array.from({ length: 12 }, (_, index) => {
    const hora = index + 11;
    return { hora: `${hora}h`, ventas: ventasPagadasHoy.filter(v => new Date(v.fechaVenta).getHours() === hora).reduce((s, p) => s + Number(p.total || 0), 0) };
  });

  const stats = [
    { value: puedeVerVentas ? soles(ventasHoy) : '—', label: 'Ventas pagadas hoy', icon: 'S/', badge: puedeVerVentas ? `${ventasPagadasHoy.length} ventas` : 'Permiso de Caja requerido', badgeType: 'green' },
    { value: String(activos.length), label: 'Pedidos activos', icon: '●', badge: 'En tiempo real', badgeType: 'blue' },
    { value: String(pedidos.length), label: 'Pedidos registrados', icon: 'P', badge: 'Desde el backend', badgeType: 'gray' },
    { value: puedeVerVentas ? soles(ventas.filter(v => String(v.estadoPago || '').toUpperCase() === 'PAGADO').reduce((s, p) => s + Number(p.total || 0), 0)) : '—', label: 'Ventas pagadas', icon: '↑', badge: puedeVerVentas ? 'Desde el backend' : 'Permiso de Caja requerido', badgeType: 'red' },
  ];

  return <main className="main-content dashboard-main">
    <Topbar titulo="Dashboard" />
    <div className="dashboard-heading"><div><p className="eyebrow">RESUMEN OPERATIVO</p><h2>Todo tu negocio, de un vistazo</h2><p>Pedidos y ventas registrados en el backend.</p></div><button className="refresh-button" onClick={cargar}>Actualizar datos</button></div>
    <section className="stats-grid">{stats.map(stat => <div className="stat-card" key={stat.label}><div className="stat-top"><div className="stat-text"><span className="stat-value">{stat.value}</span><span className="stat-label">{stat.label}</span></div><span className="stat-icon">{stat.icon}</span></div><span className={`badge badge-${stat.badgeType}`}>{stat.badge}</span></div>)}</section>
    <section className="content-grid">
      <div className="card chart-card"><div className="card-title-row"><div><h3>Ventas por hora</h3><p>Actividad registrada hoy</p></div></div>{puedeVerVentas ? <ResponsiveContainer width="100%" height={250}><BarChart data={ventasPorHora}><defs><linearGradient id="orangeBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF7A45"/><stop offset="100%" stopColor="#D32F2F"/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="hora" tick={{fontSize:12}}/><YAxis tick={{fontSize:12}}/><Tooltip formatter={v => soles(v)}/><Bar dataKey="ventas" fill="url(#orangeBar)" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer> : <p>Tu rol no tiene acceso a la información de ventas.</p>}</div>
      <div className="card pedidos-card"><div className="card-title-row"><div><h3>Pedidos activos</h3><p>{activos.length} requieren atención</p></div></div>{cargando ? <p>Cargando...</p> : activos.length === 0 ? <div className="empty-state">✓<span>No hay pedidos pendientes</span></div> : <div className="active-order-list">{activos.slice(0,5).map(p => <button className="active-order" key={p.idPedido} onClick={() => setSeleccionado(p)}><div><strong>{p.idPedido}</strong><span>{p.cliente || 'Cliente'} · {detalleTexto(p) || 'Sin detalle'}</span></div><div><b>{soles(p.total)}</b><span className={`estado-badge ${(p.estado || '').toLowerCase().replaceAll(' ', '-')}`}>{p.estado}</span></div></button>)}</div>}</div>
    </section>
      <section className="card recent-card"><div className="card-title-row"><div><h3>Últimos pedidos</h3><p>Pedidos consultados desde el backend</p></div></div><div className="table-scroll"><table className="pedidos-table"><thead><tr><th>PEDIDO</th><th>CLIENTE</th><th>FECHA</th><th>TOTAL</th><th>ESTADO</th></tr></thead><tbody>{pedidos.slice(0,8).map(p => <tr key={p.idPedido} onClick={() => setSeleccionado(p)}><td className="pedido-id">{p.idPedido}</td><td>{p.cliente || 'Cliente'}</td><td>{new Date(p.fecha).toLocaleString('es-PE')}</td><td>{soles(p.total)}</td><td><span className="estado-badge">{p.estado}</span></td></tr>)}</tbody></table></div></section>
    {seleccionado && <div className="order-modal-backdrop" onMouseDown={() => setSeleccionado(null)}><section className="order-detail-modal" onMouseDown={e => e.stopPropagation()}><div className="modal-title"><div><span className="source-chip web">{seleccionado.origen || 'Local'}</span><h2>Pedido {seleccionado.idPedido}</h2><p>{new Date(seleccionado.fecha).toLocaleString('es-PE')}</p></div><button onClick={() => setSeleccionado(null)}>×</button></div><div className="customer-detail"><div><span>Cliente</span><strong>{seleccionado.cliente || 'Cliente local'}</strong></div><div><span>Teléfono</span><strong>{seleccionado.telefono || 'No registrado'}</strong></div><div><span>Entrega</span><strong>{seleccionado.tipoEntrega === 'delivery' ? 'Delivery' : seleccionado.tipoEntrega || 'Salón'}</strong></div><div><span>Pago</span><strong>{seleccionado.metodoPago || 'No registrado'}</strong></div></div>{seleccionado.direccion && <p className="delivery-address"><b>Dirección:</b> {seleccionado.direccion}{seleccionado.referencia ? ` · ${seleccionado.referencia}` : ''}</p>}<div className="order-lines">{(seleccionado.detalles || []).map((d,i) => <div key={i}><span>{d.cantidad}x {d.productoNombre || 'Producto'} {d.tamano ? `(${d.tamano})` : ''}</span><b>{soles(d.subtotal || Number(d.precioUnitario || 0) * d.cantidad)}</b></div>)}</div><div className="modal-total"><span>Total</span><strong>{soles(seleccionado.total)}</strong></div></section></div>}
  </main>;
}

export default Dashboard;
