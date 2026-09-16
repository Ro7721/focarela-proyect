import api from "../axiosClient";

const RUTA = "/venta";

export async function listarVentas() {
  const { data } = await api.get(`${RUTA}/listar`);
  return data;
}

export async function buscarVentaPorId(idVenta) {
  const { data } = await api.get(`${RUTA}/buscar/${idVenta}`);
  return data;
}

export async function crearVenta(venta) {
  // venta: { idPedido, fechaVenta, total, metodoPago, estadoPago }
  const { data } = await api.post(`${RUTA}/insertar`, venta);
  return data;
}

export async function actualizarVenta(idVenta, venta) {
  const { data } = await api.put(`${RUTA}/actualizar/${idVenta}`, venta);
  return data;
}
