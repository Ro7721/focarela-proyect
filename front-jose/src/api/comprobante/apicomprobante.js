import api from '../api';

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
export async function abrirPdfComprobante(idComprobante, descargar = false) {
  const { data: blob } = await api.get(`${BASE_PATH}/${idComprobante}/pdf`, {
    params: descargar ? { descargar: true } : undefined,
    headers: { Accept: 'application/pdf' },
  });

  const blobUrl = window.URL.createObjectURL(blob);

  if (descargar) {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `comprobante-${idComprobante}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  }
}