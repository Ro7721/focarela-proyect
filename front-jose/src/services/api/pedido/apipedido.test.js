import { SESSION_KEY } from '../../../utils/Session';
import { consultarPedidoPublico } from './apipedido';

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => ({ numOrden: 20, estado: 'Pendiente', tipoEntrega: 'Para llevar', fecha: '2026-12-11T13:20:00' }),
  });
});

test('el seguimiento por número y celular es público y no envía credenciales', async () => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'token-personal', expiresAt: '2099-01-01T00:00:00Z' }));
  const respuesta = await consultarPedidoPublico(20, '987654321');
  expect(respuesta).toMatchObject({ estado: 'Pendiente', numOrden: 20 });
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/api/publico/pedidos/seguimiento?numOrden=20&telefono=987654321'),
    expect.objectContaining({ method: 'GET' })
  );
  const opciones = global.fetch.mock.calls[0][1];
  expect(opciones.headers.Authorization).toBeUndefined();
});

test('expone Retry-After en el error para que el seguimiento pueda respetar la pausa', async () => {
  global.fetch.mockResolvedValueOnce({
    ok: false,
    status: 429,
    headers: new Headers({ 'content-type': 'application/json', 'Retry-After': '7' }),
    json: async () => ({ type: 'error', message: 'Límite', listMessage: ['Límite'], success: false }),
  });
  let errorRecibido;
  try {
    await consultarPedidoPublico(20, '987654321');
  } catch (error) {
    errorRecibido = error;
  }
  expect(errorRecibido.response.status).toBe(429);
  expect(errorRecibido.response.headers.get('Retry-After')).toBe('7');
});
