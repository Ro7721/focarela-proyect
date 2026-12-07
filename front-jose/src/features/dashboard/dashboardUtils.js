export const normalizar = valor => String(valor ?? '').trim().toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const soles = valor => valor == null || !Number.isFinite(Number(valor))
  ? '—' : `S/ ${Number(valor).toFixed(2)}`;

export const formatoOrden = numero => numero == null
  ? 'Sin número' : `PED-${String(numero).padStart(3, '0')}`;

export const fechaLima = (fecha = new Date()) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(fecha);

export const obtenerFechaVenta = fecha => {
  if (!fecha) return '';
  const texto = String(fecha);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  if (/^\d{4}-\d{2}-\d{2}T/.test(texto) && !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)) {
    return texto.slice(0, 10);
  }
  const fechaValida = new Date(texto);
  return Number.isNaN(fechaValida.getTime()) ? '' : fechaLima(fechaValida);
};

export const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';
  const texto = String(fecha);
  const coincidencia = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/);
  if (coincidencia) {
    const [, anio, mes, dia, hora, minuto] = coincidencia;
    return `${dia}/${mes}/${anio}${hora ? ` · ${hora}:${minuto}` : ''}`;
  }
  const fechaValida = new Date(texto);
  return Number.isNaN(fechaValida.getTime()) ? 'Fecha no disponible'
    : fechaValida.toLocaleString('es-PE', {
      timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
};

export const detalleTexto = pedido => (pedido.detalles || []).map(detalle =>
  `${detalle.cantidad} × ${detalle.productoNombre || detalle.nombreProducto || detalle.nombre || 'Producto'}`,
).join(', ');

export const estadoClase = estado => normalizar(estado).replace(/\s+/g, '-');
export const esPedidoActivo = pedido => ['pendiente', 'en cocina', 'listo'].includes(normalizar(pedido.estado));
export const esVentaPagada = venta => normalizar(venta.estadoPago) === 'pagado';

export const sumarVentas = ventas => ventas.reduce((total, venta) => {
  const importe = Number(venta.total);
  return total + (venta.total != null && Number.isFinite(importe) ? Math.round(importe * 100) : 0);
}, 0) / 100;

export function mensajeError(error) {
  if (error?.response?.status === 401) return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
  if (error?.response?.status === 403) return 'No tienes permisos para consultar esta información.';
  if (error?.request && !error?.response) return 'No se pudo conectar con el servidor.';
  return 'No se pudo obtener la información. Intenta nuevamente.';
}

export function obtenerUltimosDias(hoy, cantidad = 7) {
  const fechaBase = new Date(`${hoy}T12:00:00Z`);
  return Array.from({ length: cantidad }, (_, indice) => {
    const fecha = new Date(fechaBase);
    fecha.setUTCDate(fecha.getUTCDate() - (cantidad - 1 - indice));
    const clave = fecha.toISOString().slice(0, 10);
    return { fecha: clave, dia: `${clave.slice(8, 10)}/${clave.slice(5, 7)}` };
  });
}
