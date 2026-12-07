import { createResource } from '../createResource';

const recurso = createResource('/venta');

export const listarVentas = recurso.listar;
export const buscarVentaPorId = recurso.buscarPorId;

// venta: { idPedido, fechaVenta, total, metodoPago, estadoPago }
export const crearVenta = recurso.crear;
export const actualizarVenta = recurso.actualizar;
export const eliminarVenta = recurso.eliminar;
