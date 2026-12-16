import environment from '../../config/environment';
import { leerSesion, borrarSesion, notificarSesionExpirada } from '../../utils/Session';

const baseURL = (process.env.REACT_APP_API_URL || environment.api_url || '').replace(/\/$/, '');
const LOGIN_PATH = '/usuario/login';
const PUBLIC_ORDER_PATH = '/api/publico/pedidos';
const RUTAS_LECTURA_PUBLICA = new Set([
  '/producto/listar',
  '/producto/buscar',
  '/categoria/listar',
]);

// Allowlist de rutas públicas; las rutas admin no quedan incluidas por prefijo.
function esLecturaPublica(path, method) {
  if (method !== 'GET') return false;
  return RUTAS_LECTURA_PUBLICA.has(path)
    || /^\/producto\/buscar\/[^/]+$/.test(path)
    || /^\/producto\/categoria\/[^/]+$/.test(path);
}

function esPedidoPublico(path, method) {
  return method === 'POST' && path === PUBLIC_ORDER_PATH;
}

function esSeguimientoPedidoPublico(path, method) {
  return method === 'GET' && /^\/api\/publico\/pedidos\/[^/]+$/.test(path);
}

async function request(method, path, body, config = {}) {
  const query = config.params
    ? new URLSearchParams(
        Object.entries(config.params)
          .filter(([, v]) => v !== undefined && v !== null)
          .map(([k, v]) => [k, String(v)])
      ).toString()
    : '';
  const urlPath = query ? `${path}${path.includes('?') ? '&' : '?'}${query}` : path;

  const headers = { Accept: 'application/json', ...config.headers };
  const token = leerSesion()?.token || null;
  const pedidoPublico = esPedidoPublico(path, method);
  const seguimientoPublico = esSeguimientoPedidoPublico(path, method);

  if (!token && path !== LOGIN_PATH && !pedidoPublico && !seguimientoPublico && !esLecturaPublica(path, method)) {
    const error = new Error('Inicia sesión para consultar los datos del sistema.');
    error.response = { status: 401, data: null };
    throw error;
  }
  if (token && !pedidoPublico && !seguimientoPublico) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${baseURL}${urlPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal: config.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('No se pudo conectar con el servidor. Verifica que el backend esté disponible.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = response.status === 204
    ? null
    : contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : contentType.includes('application/pdf') || contentType.startsWith('image/')
        ? await response.blob()
        : await response.text();

  // 401 con token enviado = token vencido, inválido o usuario desactivado
  if (response.status === 401 && path !== LOGIN_PATH && token && !pedidoPublico) {
    borrarSesion();
    notificarSesionExpirada();
  }

  if (!response.ok) {
    const textoError = typeof data === 'string' ? data : '';
    let message =
      data?.listMessage?.join(' ') || data?.message || data?.error || textoError || '';
    if (!message) {
      if (response.status === 403) message = 'No tienes permisos para realizar esta acción.';
      else if (response.status === 401) message = 'Credenciales inválidas o sesión no válida.';
      else message = `Error ${response.status}`;
    }
    const error = new Error(message);
    error.response = { status: response.status, data, headers: response.headers };
    throw error;
  }
  return { data, status: response.status, headers: response.headers };
}

const api = {
  get: (path, config) => request('GET', path, undefined, config),
  post: (path, body, config) => request('POST', path, body, config),
  put: (path, body, config) => request('PUT', path, body, config),
  delete: (path, config) => request('DELETE', path, undefined, config),
};

export default api;
