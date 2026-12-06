/**
 * Enrutamiento mínimo basado en hash.
 * No requiere dependencias y funciona al abrir el build como archivo estático
 * o servido desde Spring Boot sin reglas de fallback para rutas profundas.
 */
export function getHashPath() {
  const hash = window.location.hash.replace(/^#/, '');
  return hash || '/';
}

export function navegar(path, { replace = false } = {}) {
  const destino = String(path || '/');
  const hash = `#${destino}`;

  if (window.location.hash === hash) return;

  if (replace) {
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history.replaceState({}, '', url);
    window.dispatchEvent(new Event('hashchange'));
    return;
  }

  window.location.hash = destino;
}

/**
 * Si el usuario llega con una URL antigua tipo /admin/pedidos, la convierte
 * a la ruta hash equivalente para no perder el enlace.
 */
export function migrateLegacyAdminPath() {
  const { pathname, hash } = window.location;
  if (hash) return;

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const suffix = pathname.replace(/^\/admin/, '') || '/dashboard';
    const destino = `/admin${suffix}`;
    window.history.replaceState({}, '', `/${window.location.search}#${destino}`);
    window.dispatchEvent(new Event('hashchange'));
  }
}
