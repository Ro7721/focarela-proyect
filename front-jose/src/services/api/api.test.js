import api from './api';
import { guardarSesion, SESSION_KEY, EVENTO_SESION_EXPIRADA } from '../../utils/Session';

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
});
afterEach(() => { delete global.fetch; });

const respuesta = status => ({
  status, ok: status >= 200 && status < 300,
  headers: { get: () => 'application/json' },
  json: async () => ({}),
});

test('una pérdida de conexión informa el fallo', async () => {
  global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(api.get('/producto/listar')).rejects.toThrow('No se pudo conectar');
});

test('una ruta privada sin sesión no se envía', async () => {
  await expect(api.get('/usuario/listar')).rejects.toMatchObject({ response: { status: 401 } });
  expect(global.fetch).not.toHaveBeenCalled();
});

test('401 invalida la sesión y 403 conserva la sesión', async () => {
  guardarSesion({ token: 'prueba', expiresAt: new Date(Date.now() + 60000).toISOString() });
  const expirada = jest.fn();
  window.addEventListener(EVENTO_SESION_EXPIRADA, expirada);
  try {
    global.fetch.mockResolvedValueOnce(respuesta(403)).mockResolvedValueOnce(respuesta(401));
    await expect(api.get('/usuario/listar')).rejects.toMatchObject({ response: { status: 403 } });
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
    await expect(api.get('/usuario/listar')).rejects.toMatchObject({ response: { status: 401 } });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(expirada).toHaveBeenCalledTimes(1);
  } finally {
    window.removeEventListener(EVENTO_SESION_EXPIRADA, expirada);
  }
});
