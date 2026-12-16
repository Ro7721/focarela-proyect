import api from '../api';
import { iniciarDescargaPdf } from '../../../utils/descargaPdf';

const BASE_PATH = '/comprobante';

// GET /comprobante/venta/{idVenta}
export async function obtenerComprobantePorVenta(idVenta) {
  const { data } = await api.get(`${BASE_PATH}/venta/${idVenta}`);
  return data;
}

// GET /comprobante/{idComprobante}
export async function obtenerComprobantePorId(idComprobante) {
  const { data } = await api.get(`${BASE_PATH}/${idComprobante}`);
  return data;
}

// GET /comprobante/{idComprobante}/pdf (Vista previa o descarga)
export async function abrirPdfComprobante(idComprobante, descargar = false, nombre = 'Focarela-Comprobante.pdf') {
  const { data: blob } = await api.get(`${BASE_PATH}/${idComprobante}/pdf`, {
    params: descargar ? { descargar: true } : undefined,
    headers: { Accept: 'application/pdf' },
  });

  if (descargar) {
    await iniciarDescargaPdf(blob, nombre);
  } else {
    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }
}
