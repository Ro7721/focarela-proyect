import {
  normalizar, soles, formatoOrden, obtenerFechaVenta, esPedidoActivo,
  esVentaPagada, sumarVentas, obtenerUltimosDias, formatoFecha,
} from './dashboardUtils';

export default function useDashboardResumen({
  pedidos, ventas, hoy, busqueda, filtroEstado, pagina, setBusqueda,
  setFiltroEstado, setPagina, puedeVerVentas, pedidosCargados, mostrarTodosActivos,
  ventasCargadas, errorPedidos, errorVentas,
}) {
  const prioridadPedido = pedido => pedido.estado === 'Entregado' ? 3
    : pedido.estado === 'Listo' && !esVentaPagada({ estadoPago: pedido.estadoPago }) ? 0
      : pedido.estado === 'Listo' ? 1 : 2;
  const activos = pedidos.filter(esPedidoActivo).sort((a, b) =>
    prioridadPedido(a) - prioridadPedido(b)
      || String(a.fecha || '').localeCompare(String(b.fecha || '')));
  const activosVisibles = mostrarTodosActivos ? activos : activos.slice(0, 5);
  const pedidosHoy = pedidos.filter(p => obtenerFechaVenta(p.fecha) === hoy);
  const ventasPagadas = ventas.filter(esVentaPagada);
  const ventasPagadasHoy = ventasPagadas.filter(v => obtenerFechaVenta(v.fechaVenta) === hoy);
  const ventasHoy = sumarVentas(ventasPagadasHoy);
  const totalVentasPagadas = sumarVentas(ventasPagadas);
  const ventasPorDia = obtenerUltimosDias(hoy).map(dia => ({
    ...dia,
    ventas: sumarVentas(ventasPagadas.filter(v => obtenerFechaVenta(v.fechaVenta) === dia.fecha)),
  }));
  const totalSemana = ventasPorDia.reduce((total, dia) => total + dia.ventas, 0);
  const pedidosFiltrados = [...pedidos].sort((a, b) => prioridadPedido(a) - prioridadPedido(b)
    || String(a.fecha || '').localeCompare(String(b.fecha || ''))).filter(pedido => {
    const coincideBusqueda = [formatoOrden(pedido.numOrden), pedido.numOrden, pedido.cliente, pedido.estado,
      pedido.referencia, pedido.nota, pedido.tipoEntrega, pedido.fecha, formatoFecha(pedido.fecha)]
      .some(valor => normalizar(valor).includes(normalizar(busqueda)));
    return coincideBusqueda && (filtroEstado === 'todos'
      || normalizar(pedido.estado) === filtroEstado);
  });
  const porPagina = 8;
  const totalPaginas = Math.max(1, Math.ceil(pedidosFiltrados.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * porPagina;
  const pedidosVisibles = pedidosFiltrados.slice(inicio, inicio + porPagina);
  const limpiarFiltros = () => { setBusqueda(''); setFiltroEstado('todos'); setPagina(1); };
  const valorPedidos = valor => pedidosCargados ? String(valor) : '—';
  const valorVentas = valor => ventasCargadas ? soles(valor) : '—';
  const stats = [
    ...(puedeVerVentas ? [{ value: valorVentas(ventasHoy), label: 'Ventas pagadas hoy', icon: 'ventas',
      badge: ventasCargadas ? `${ventasPagadasHoy.length} ventas pagadas` : 'Datos no disponibles',
      badgeType: 'green', desactualizado: Boolean(errorVentas) }] : []),
    { value: valorPedidos(activos.length), label: 'Pedidos activos', icon: 'reloj',
      badge: pedidosCargados ? 'Pendientes de atención' : 'Datos no disponibles',
      badgeType: 'orange', desactualizado: Boolean(errorPedidos) },
    { value: valorPedidos(pedidosHoy.length), label: 'Pedidos de hoy', icon: 'pedidos',
      badge: 'Registrados durante el día', badgeType: 'blue', desactualizado: Boolean(errorPedidos) },
    { value: valorPedidos(pedidos.length), label: 'Pedidos registrados', icon: 'pedidos',
      badge: 'Historial disponible', badgeType: 'gray', desactualizado: Boolean(errorPedidos) },
    ...(puedeVerVentas ? [{ value: valorVentas(totalVentasPagadas), label: 'Ventas pagadas acumuladas',
      icon: 'grafico', badge: 'Historial de ventas', badgeType: 'green',
      desactualizado: Boolean(errorVentas) }] : []),
  ];
  return { activos, activosVisibles, pedidosHoy, ventasPagadasHoy, ventasHoy,
    totalVentasPagadas, ventasPorDia, totalSemana, pedidosFiltrados, pedidosVisibles,
    totalPaginas, paginaActual, inicio, limpiarFiltros, stats };
}
