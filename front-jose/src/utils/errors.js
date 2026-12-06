/**
 * Normaliza los errores que lanza la capa de API (fetch) para que las vistas
 * puedan mostrar siempre un mensaje útil sin depender de la forma exacta.
 */
export function getErrorMessage(error, fallback = 'Ocurrió un error inesperado. Inténtalo de nuevo.') {
  if (!error) return fallback;

  const data = error.response?.data;
  const desdeLista = Array.isArray(data?.listMessage)
    ? data.listMessage.filter(Boolean).join(' ')
    : '';

  const mensaje =
    desdeLista ||
    data?.message ||
    data?.error ||
    (typeof data === 'string' ? data : '') ||
    error.message;

  return String(mensaje || '').trim() || fallback;
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}

export function isAuthError(error) {
  return error?.response?.status === 401 || error?.response?.status === 403;
}
