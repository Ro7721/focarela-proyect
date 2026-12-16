export function nombreComprobante(tipo, numeroPedido, numeroComprobante) {
  const limpiar = valor => String(valor || '').replace(/[^a-zA-Z0-9-]/g, '');
  const tipoSeguro = limpiar(tipo).toLowerCase();
  const etiqueta = tipoSeguro ? tipoSeguro[0].toUpperCase() + tipoSeguro.slice(1) : 'Comprobante';
  const pedido = numeroPedido != null ? `PED-${String(numeroPedido).padStart(3, '0')}` : '';
  return `Focarela-${etiqueta}-${pedido || limpiar(numeroComprobante) || 'Documento'}.pdf`;
}

export async function iniciarDescargaPdf(archivo, nombre) {
  if (!(archivo instanceof Blob) || archivo.size < 5 || await archivo.slice(0, 5).text() !== '%PDF-') {
    throw new Error('El servidor devolvió un PDF inválido.');
  }
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  try {
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
  } finally {
    enlace.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
