import api from "../axiosClient";

const RUTA = "/inventario";

export async function listarInventario() {
  const { data } = await api.get(`${RUTA}/listar`);
  return data;
}

export async function buscarInventarioPorId(idInventario) {
  const { data } = await api.get(`${RUTA}/buscar/${idInventario}`);
  return data;
}

export async function crearInventario(inventario) {
  // inventario: { nombreInsumo, cantidad, unidadMedida, stockMinimo }
  const { data } = await api.post(`${RUTA}/insertar`, inventario);
  return data;
}

export async function actualizarInventario(idInventario, inventario) {
  const { data } = await api.put(`${RUTA}/actualizar/${idInventario}`, inventario);
  return data;
}

export async function eliminarInventario(idInventario) {
  const { data } = await api.delete(`${RUTA}/eliminar/${idInventario}`);
  return data;
}
