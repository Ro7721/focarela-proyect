export const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const sumarMontos = valores =>
  valores.reduce((total, valor) => total + Math.round(Number(valor) * 100), 0) / 100;

export function validarMonto(valor) {
  if (valor == null || valor === '' || !Number.isFinite(Number(valor)) || Number(valor) < 0) {
    throw new Error('Se encontraron importes inválidos.');
  }
  return Number(valor);
}

export function normalizarMetodo(metodo) {
  const valor = normalizar(metodo);
  if (valor === 'efectivo') return 'Efectivo';
  if (['yape', 'plin', 'yape/plin', 'yape / plin'].includes(valor)) return 'Yape/Plin';
  if (valor === 'tarjeta') return 'Tarjeta';
  return String(metodo || '').trim() || 'Sin especificar';
}

export function calcularMetodos(movimientos) {
  const metodos = new Map([['Efectivo', 0], ['Yape/Plin', 0], ['Tarjeta', 0]]);
  movimientos.forEach(movimiento => {
    const metodo = movimiento.metodo;
    metodos.set(metodo, sumarMontos([metodos.get(metodo) || 0, movimiento.monto]));
  });
  return Array.from(metodos, ([nombre, monto]) => ({ nombre, monto }));
}

export function estaCerrada(caja) {
  return caja.estado === true || caja.estado === 1
    || normalizar(caja.estado) === 'true'
    || normalizar(caja.estado) === '1'
    || normalizar(caja.estado) === 'cerrado';
}
