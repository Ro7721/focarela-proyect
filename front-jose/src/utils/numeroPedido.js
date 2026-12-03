export function mostrarNumeroPedido(numeroPedido) {
  if (numeroPedido === null || numeroPedido === undefined || numeroPedido === '') return 'Número pendiente';
  const digitos = String(numeroPedido).replace(/^PED-/i, '');
  return `PED-${digitos.padStart(6, '0')}`;
}
