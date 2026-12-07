import { createResource } from '../createResource';
import api from '../api';

const recurso = createResource('/producto');

export const listarProductos = recurso.listar;
export async function listarProductosAdmin() {
  const { data } = await api.get('/producto/admin/listar');
  return data;
}
export const buscarProductoPorId = recurso.buscarPorId;
export const buscarProductosPorNombre = recurso.buscarPorNombre;

export async function listarProductosPorCategoria(idCategoria) {
  const { data } = await api.get(`/producto/categoria/${encodeURIComponent(idCategoria)}`);
  return data;
}

// producto: { idCategoria, nombre, descripcion, precio, imagen, estado }
export const crearProducto = recurso.crear;
export const actualizarProducto = recurso.actualizar;

// Eliminación lógica: el backend pone estado = false.
export const eliminarProducto = recurso.eliminar;
