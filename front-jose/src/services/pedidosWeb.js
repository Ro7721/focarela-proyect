const STORAGE_KEY = 'focarela_pedidos_web';

export function listarPedidosWeb() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function guardarPedidoWeb(datos) {
  const pedidos = listarPedidosWeb();
  const pedido = {
    idPedido: `WEB-${Date.now().toString().slice(-6)}`,
    fecha: new Date().toISOString(),
    estado: 'Pendiente',
    origen: 'Web',
    ...datos,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([pedido, ...pedidos]));
  window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
  return pedido;
}

export function actualizarEstadoPedidoWeb(idPedido, estado) {
  const pedidos = listarPedidosWeb().map((pedido) =>
    pedido.idPedido === idPedido ? { ...pedido, estado } : pedido
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pedidos));
  window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
  return pedidos;
}
