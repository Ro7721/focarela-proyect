import { createResource } from '../createResource';

const recurso = createResource('/categoria-gasto');

export const listarCategoriasGasto = recurso.listar;

// categoriaGasto: { nombre, descripcion }
export const crearCategoriaGasto = recurso.crear;
export const actualizarCategoriaGasto = recurso.actualizar;
export const eliminarCategoriaGasto = recurso.eliminar;
