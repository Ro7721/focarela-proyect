export function validarLista(respuesta, mensaje = 'El servidor devolvió datos inválidos.') {
  const datos = respuesta?.data ?? respuesta;
  if (!Array.isArray(datos)) throw new Error(mensaje);
  return datos;
}

export function validarRespuesta(
  respuesta,
  mensaje = 'No se pudo completar la operación.'
) {
  const datos = respuesta?.data ?? respuesta;
  const tipo = String(datos?.type ?? '').trim().toLowerCase();
  if (tipo === 'error' || datos?.success === false) {
    throw new Error(
      Array.isArray(datos.listMessage)
        ? datos.listMessage.join(' ')
        : datos.message || mensaje
    );
  }
  return datos;
}
