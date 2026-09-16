import api from "../axiosClient";

const RUTA = "/categoria-gasto";

export async function listarCategoriasGasto() {
  const { data } = await api.get(`${RUTA}/listar`);
  return data;
}

export async function crearCategoriaGasto(categoriaGasto) {
  // categoriaGasto: { nombre, descripcion }
  const { data } = await api.post(`${RUTA}/insertar`, categoriaGasto);
  return data;
}

export async function actualizarCategoriaGasto(idCategoriaGasto, categoriaGasto) {
  const { data } = await api.put(`${RUTA}/actualizar/${idCategoriaGasto}`, categoriaGasto);
  return data;
}

export async function eliminarCategoriaGasto(idCategoriaGasto) {
  const { data } = await api.delete(`${RUTA}/eliminar/${idCategoriaGasto}`);
  return data;
}
