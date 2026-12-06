import { createResource } from '../createResource';

const recurso = createResource('/pedido');

export const listarPedidos = recurso.listar;
export const buscarPedidoPorId = recurso.buscarPorId;

// pedido: { idCliente, idUsuario, estado, detalles: [{ idProducto, cantidad }] }
export const crearPedido = recurso.crear;
export const actualizarPedido = recurso.actualizar;
export const eliminarPedido = recurso.eliminar;
