import { createResource } from '../createResource';

const recurso = createResource('/inventario');

export const listarInventario = recurso.listar;
export const buscarInventarioPorId = recurso.buscarPorId;

// inventario: { nombreInsumo, cantidad, unidadMedida, stockMinimo }
export const crearInventario = recurso.crear;
export const actualizarInventario = recurso.actualizar;
export const eliminarInventario = recurso.eliminar;
