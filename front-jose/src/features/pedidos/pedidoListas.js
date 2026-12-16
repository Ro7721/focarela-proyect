import { normalizar, formatoOrden, formatoFecha } from './pedidoUtils';

export function filtrarProductos(productos, busqueda) {
  return productos.filter(producto => normalizar(
    `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
  ).includes(normalizar(busqueda)));
}

export function filtrarPedidosActivos(pedidos, busqueda, filtroEstado, nombreCliente) {
  return pedidos.filter(pedido => {
    const coincideBusqueda = [formatoOrden(pedido.numOrden), pedido.numOrden, nombreCliente(pedido),
      pedido.referencia, pedido.tipoEntrega, pedido.estado, pedido.fecha, formatoFecha(pedido.fecha)]
      .some(valor => normalizar(valor).includes(normalizar(busqueda)));
    const coincideEstado = filtroEstado === 'todos' || pedido.estado === filtroEstado;
    return coincideBusqueda && coincideEstado;
  });
}

export function ordenarPedidosPorPrioridad(pedidos, esCocina = false) {
  const prioridad = pedido => esCocina
    ? (pedido.estado === 'Pendiente' ? 0 : 1)
    : pedido.estado === 'Entregado' ? 3
      : pedido.estado === 'Listo' && normalizar(pedido.estadoPago) !== 'pagado' ? 0
        : pedido.estado === 'Listo' ? 1 : 2;
  return [...pedidos].sort((a, b) => prioridad(a) - prioridad(b)
    || String(a.fecha || '').localeCompare(String(b.fecha || '')));
}
