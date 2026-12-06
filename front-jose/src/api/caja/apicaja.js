import { createResource } from '../createResource';

const recurso = createResource('/caja');

export const listarCajas = recurso.listar;
export const buscarCajaPorId = recurso.buscarPorId;

// caja: { idUsuario, fecha, totalIngresos, totalEgresos, saldoFinal, estado }
export const crearCaja = recurso.crear;
export const actualizarCaja = recurso.actualizar;
export const eliminarCaja = recurso.eliminar;
