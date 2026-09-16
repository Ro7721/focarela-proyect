import api from "../axiosClient";

const RUTA = "/gasto";

export async function listarGastos() {
  const { data } = await api.get(`${RUTA}/listar`);
  return data;
}

export async function buscarGastoPorId(idGasto) {
  const { data } = await api.get(`${RUTA}/buscar/${idGasto}`);
  return data;
}

export async function crearGasto(gasto) {
  // gasto: { idCategoriaGasto, monto, fecha, descripcion }
  const { data } = await api.post(`${RUTA}/insertar`, gasto);
  return data;
}

export async function actualizarGasto(idGasto, gasto) {
  const { data } = await api.put(`${RUTA}/actualizar/${idGasto}`, gasto);
  return data;
}

export async function eliminarGasto(idGasto) {
  const { data } = await api.delete(`${RUTA}/eliminar/${idGasto}`);
  return data;
}
