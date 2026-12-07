export function mensajeError(error) {
  const estado = error?.response?.status;
  if (estado === 401) return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  if (estado === 403) return 'No tienes permisos para realizar esta operación.';
  if (estado === 409) return 'Ya existe un cierre o un conflicto con los datos registrados.';
  if (error?.request && !error?.response) return 'No se pudo establecer conexión con el servidor.';
  return error?.message || 'Ocurrió un error inesperado.';
}
