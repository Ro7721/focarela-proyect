export const SESSION_KEY = 'focarela_session';
export const EVENTO_SESION_EXPIRADA = 'focarela:sesion-expirada';

// Decodifica el payload del JWT (solo para leer "exp"; NO valida la firma, eso lo hace el back)
export function decodificarJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
  } catch {
    return null;
  }
}

// Devuelve la sesión guardada o null. Si está vencida o corrupta, la borra.
export function leerSesion() {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!value?.token || !value?.expiresAt || Date.parse(value.expiresAt) <= Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return value;
  } catch {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignorar */ }
    return null;
  }
}

export function guardarSesion(sesion) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
}

export function borrarSesion() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignorar */ }
}

export function notificarSesionExpirada() {
  window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
}