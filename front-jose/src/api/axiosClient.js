import environment from '../environment/environment';

const baseURL = (process.env.REACT_APP_API_URL || environment.api_url || '').replace(/\/$/, '');

function esLecturaPublica(path, method) {
  if (method !== 'GET') return false;
  return path.startsWith('/producto/') || path === '/categoria/listar';
}

async function request(method, path, body, config = {}) {
  const query = config.params ? new URLSearchParams(Object.entries(config.params).filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => [key, String(value)])).toString() : '';
  const urlPath = query ? `${path}${path.includes('?') ? '&' : '?'}${query}` : path;
  const headers = { Accept: 'application/json', ...config.headers };
  const token = (() => {
    try { return JSON.parse(sessionStorage.getItem('focarela_session') || 'null')?.token; } catch { return null; }
  })();
  if (!token && path !== '/usuario/login' && !esLecturaPublica(path, method)) {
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
  const data = response.status === 204 ? null : contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : contentType.includes('application/pdf') || contentType.startsWith('image/')
      ? await response.blob()
      : await response.text();

  if (response.status === 401 && path !== '/usuario/login') {
    sessionStorage.removeItem('focarela_session');
    window.dispatchEvent(new Event('focarela:sesion-expirada'));
  }
  if (!response.ok) {
    const message = data?.listMessage?.join(' ') || data?.message || data?.error || (typeof data === 'string' && data) || `Error ${response.status}`;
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
  delete: (path, config) => request('DELETE', path, undefined, config),
};

export default api;
