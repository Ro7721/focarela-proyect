import { createResource } from '../createResource';
import api from '../api';

const recurso = createResource('/pedido');

export const listarPedidos = recurso.listar;
export const buscarPedidoPorId = recurso.buscarPorId;

// pedido: { idCliente, idUsuario, estado, detalles: [{ idProducto, cantidad }] }
export const crearPedido = recurso.crear;
export const actualizarPedido = recurso.actualizar;
export const eliminarPedido = recurso.eliminar;

export async function crearPedidoPublico(datos, claveIdempotencia) {
  const { data } = await api.post('/api/publico/pedidos', datos, {
    headers: { 'Idempotency-Key': claveIdempotencia },
  });
  return data;
}

export async function consultarPedidoPublico(numOrden, telefono, config = {}) {
  const { data } = await api.get('/api/publico/pedidos/seguimiento', {
    ...config,
    params: { numOrden, telefono },
  });
  return data;
}
