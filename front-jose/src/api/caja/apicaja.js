import api from "../axiosClient";

const RUTA = "/caja";

export async function listarCajas() {
  const { data } = await api.get(`${RUTA}/listar`);
  return data;
}

export async function buscarCajaPorId(idCaja) {
  const { data } = await api.get(`${RUTA}/buscar/${idCaja}`);
  return data;
}

export async function crearCaja(caja) {
  // caja: { idUsuario, fecha, totalIngresos, totalEgresos, saldoFinal, estado }
  const { data } = await api.post(`${RUTA}/insertar`, caja);
  return data;
}

export async function actualizarCaja(idCaja, caja) {
  const { data } = await api.put(`${RUTA}/actualizar/${idCaja}`, caja);
  return data;
}

export async function eliminarCaja(idCaja) {
  const { data } = await api.delete(`${RUTA}/eliminar/${idCaja}`);
  return data;
}
