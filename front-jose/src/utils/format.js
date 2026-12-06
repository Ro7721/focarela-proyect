const LOCALE = 'es-PE';

export function formatCurrency(value) {
  const numero = Number(value);
  if (!Number.isFinite(numero)) return 'S/ 0.00';
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(numero);
}

export function formatDate(value) {
  if (!value) return '—';
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(fecha);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const fecha = new Date(value);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(fecha);
}

export function todayISO() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function toNumber(value, fallback = 0) {
  const numero = Number(value);
  return Number.isFinite(numero) ? numero : fallback;
}
