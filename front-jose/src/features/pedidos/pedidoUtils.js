import { formatCurrency, normalizeText, todayISO } from "../../utils/format";

// ==========================================
// CONSTANTES Y FUNCIONES AUXILIARES
// ==========================================

export const ESTADOS = {
  Pendiente: {
    siguiente: 'En cocina',
    accion: 'Iniciar preparación'
  },
  'En cocina': {
    siguiente: 'Listo',
    accion: 'Marcar como listo'
  },
  Listo: {
    siguiente: 'Entregado',
    accion: 'Entregar pedido'
  },
  Entregado: {
    siguiente: null,
    accion: null
  }
};

export const FORMULARIO_INICIAL = {
  idCliente: '',
  tipo: 'Salón',
  metodoPago: 'Efectivo',
  comprobante: 'Boleta',
  referencia: '',
  dniCliente: '',
  rucCliente: '',
  razonSocialCliente: '',
  nombreClienteNuevo: '',
  telefonoClienteNuevo: ''
};

export const normalizar = normalizeText;

export const formatoOrden = numero =>
  numero == null
    ? 'Sin número'
    : `PED-${String(numero).padStart(3, '0')}`;

export const soles = valor => {
  if (valor == null || !Number.isFinite(Number(valor))) {
    return '—';
  }

  return formatCurrency(valor);
};

export const fechaActual = todayISO;

export const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  const fechaValida = new Date(texto);

  return Number.isNaN(fechaValida.getTime())
    ? 'Fecha no disponible'
    : fechaValida.toLocaleString('es-PE');
};

export const obtenerDatos = respuesta =>
  respuesta?.data ?? respuesta;

export function mensajeError(error) {
  const datos = error.response?.data;

  if (error.response?.status === 401) {
    return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
  }

  if (error.response?.status === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (error.request && !error.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  return (
    (Array.isArray(datos?.listMessage)
      ? datos.listMessage.join(' ')
      : null) ||
    datos?.message ||
    error.message ||
    'Ocurrió un error inesperado.'
  );
}

export function validarRespuesta(respuesta) {
  const datos = obtenerDatos(respuesta);

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.error ||
    datos?.success === false
  ) {
    throw new Error(
      (Array.isArray(datos?.listMessage)
        ? datos.listMessage.join(' ')
        : null) ||
      datos?.message ||
      'El servidor rechazó la operación.'
    );
  }

  return datos;
}

export function validarLista(respuesta) {
  const datos = validarRespuesta(respuesta);

  if (!Array.isArray(datos)) {
    throw new Error('El servidor devolvió información inválida.');
  }

  return datos;
}

export function iconoProducto(producto) {
  const texto = normalizar(
    `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
  );

  if (/bebida|gaseosa|coca|inca kola|jugo|agua/.test(texto)) {
    return '🥤';
  }

  if (/hamburguesa/.test(texto)) return '🍔';
  if (/papas/.test(texto)) return '🍟';
  if (/pasta|lasana|espagueti/.test(texto)) return '🍝';
  if (/postre|helado/.test(texto)) return '🍨';
  if (/pizza/.test(texto)) return '🍕';

  return '🍽️';
}

