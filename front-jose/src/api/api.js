import environment from '../environment/environment';
import { leerSesion, borrarSesion, notificarSesionExpirada } from '../utils/Session';

const baseURL = (process.env.REACT_APP_API_URL || environment.api_url || '').replace(/\/$/, '');
const LOGIN_PATH = '/usuario/login';

// Solo déjalo si el back permite estos GET sin token. Si no, haz que devuelva false siempre.
function esLecturaPublica(path, method) {
  if (method !== 'GET') return false;
  return path.startsWith('/producto/') || path === '/categoria/listar';
}

function esEscrituraPublica(path, method) {
  return method === 'POST' && path === '/pedido/publico';
}

function esEscrituraPublica(path, method) {
  return method === 'POST' && path === '/pedido/publico';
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

  if (!token && path !== LOGIN_PATH && !esLecturaPublica(path, method) && !esEscrituraPublica(path, method)) {
    const error = new Error('Inicia sesión para consultar los datos del sistema.');
    error.response = { status: 401, data: null };
    throw error;
  }
  if (token) headers.Authorization = `Bearer ${token}`;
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
  if (response.status === 401 && path !== LOGIN_PATH && token) {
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
    error.response = { status: response.status, data };
    throw error;
  }
  return { data, status: response.status, headers: response.headers };
}

const api = {
  get: (path, config) => request('GET', path, undefined, config),
  post: (path, body, config) => request('POST', path, body, config),
  put: (path, body, config) => request('PUT', path, body, config),
  patch: (path, body, config) => request('PATCH', path, body, config),
  delete: (path, config) => request('DELETE', path, undefined, config),
};

export default api;