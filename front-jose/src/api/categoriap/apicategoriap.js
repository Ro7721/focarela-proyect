import { createResource } from '../createResource';

const recurso = createResource('/categoria');

export const listarCategorias = recurso.listar;

// categoria: { nombre, descripcion }
export const crearCategoria = recurso.crear;
export const actualizarCategoria = recurso.actualizar;
export const eliminarCategoria = recurso.eliminar;
