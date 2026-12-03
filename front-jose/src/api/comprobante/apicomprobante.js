import api from '../api';

export async function listarComprobantes() {
  const { data } = await api.get('/comprobante/listar');
  return data;
}
