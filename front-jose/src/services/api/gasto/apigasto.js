import { createResource } from '../createResource';

const recurso = createResource('/gasto');

export const listarGastos = recurso.listar;
export const buscarGastoPorId = recurso.buscarPorId;

// gasto: { idCategoriaGasto, monto, fecha, descripcion }
export const crearGasto = recurso.crear;
export const actualizarGasto = recurso.actualizar;
export const eliminarGasto = recurso.eliminar;
