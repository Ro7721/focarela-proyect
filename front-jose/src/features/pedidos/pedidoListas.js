import { normalizar, formatoOrden } from './pedidoUtils';

export function filtrarProductos(productos, busqueda) {
  return productos.filter(producto => normalizar(
    `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
  ).includes(normalizar(busqueda)));
}

export function filtrarPedidosActivos(pedidos, busqueda, filtroEstado, nombreCliente) {
  return pedidos.filter(pedido => {
    const coincideBusqueda = [formatoOrden(pedido.numOrden), nombreCliente(pedido),
      pedido.referencia, pedido.tipoEntrega, pedido.estado]
      .some(valor => normalizar(valor).includes(normalizar(busqueda)));
    const coincideEstado = filtroEstado === 'todos' || pedido.estado === filtroEstado;
    return coincideBusqueda && coincideEstado;
  });
}
