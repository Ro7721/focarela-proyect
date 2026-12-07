export const fechaLima = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

export const obtenerFecha = fecha => {
  if (!fecha) return '';
  const texto = String(fecha);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  if (/^\d{4}-\d{2}-\d{2}T/.test(texto) && !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)) {
    return texto.slice(0, 10);
  }
  const fechaValida = new Date(texto);
  if (Number.isNaN(fechaValida.getTime())) return '';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fechaValida);
};

export const formatoFecha = fecha => {
  const valor = obtenerFecha(fecha);
  if (!valor) return 'Sin fecha';
  const [anio, mes, dia] = valor.split('-');
  return `${dia}/${mes}/${anio}`;
};

export const formatoHora = fecha => {
  if (!fecha) return '—';
  const texto = String(fecha);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return '—';
  if (/^\d{4}-\d{2}-\d{2}T/.test(texto) && !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)) {
    return texto.slice(11, 16);
  }
  const fechaValida = new Date(texto);
  if (Number.isNaN(fechaValida.getTime())) return '—';
  return fechaValida.toLocaleTimeString('es-PE', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

export const soles = valor => {
  if (valor == null || !Number.isFinite(Number(valor))) return '—';
  return `S/ ${Number(valor).toFixed(2)}`;
};

export const formatoOrden = numero =>
  numero == null ? 'Sin número' : `PED-${String(numero).padStart(3, '0')}`;
