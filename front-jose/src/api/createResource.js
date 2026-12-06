import api from './api';

/**
 * Genera las operaciones CRUD estándar de los recursos REST del backend.
 * Evita repetir la misma estructura en cada módulo de src/api.
 */
export function createResource(ruta) {
  const base = `/${String(ruta).replace(/^\/+|\/+$/g, '')}`;

  return {
    listar: async () => (await api.get(`${base}/listar`)).data,
    buscarPorId: async id => (await api.get(`${base}/buscar/${encodeURIComponent(id)}`)).data,
    buscarPorNombre: async nombre =>
      (await api.get(`${base}/buscar`, { params: { nombre } })).data,
    crear: async payload => (await api.post(`${base}/insertar`, payload)).data,
    actualizar: async (id, payload) =>
      (await api.put(`${base}/actualizar/${encodeURIComponent(id)}`, payload)).data,
    eliminar: async id => (await api.delete(`${base}/eliminar/${encodeURIComponent(id)}`)).data,
  };
}
