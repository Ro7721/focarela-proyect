import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './home';
import { listarProductos } from '../../services/api/producto/apiproducto';
import { listarCategorias } from '../../services/api/categoriap/apicategoriap';
import { consultarPedidoPublico, crearPedidoPublico } from '../../services/api/pedido/apipedido';

jest.mock('../../services/api/producto/apiproducto', () => ({ listarProductos: jest.fn() }));
jest.mock('../../services/api/categoriap/apicategoriap', () => ({ listarCategorias: jest.fn() }));
jest.mock('../../services/api/pedido/apipedido', () => ({
  crearPedidoPublico: jest.fn(),
  consultarPedidoPublico: jest.fn(),
}));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  Object.defineProperty(window, 'crypto', {
    configurable: true,
    value: { randomUUID: () => '63a8c966-d607-4fbf-9e7d-6846a1655f8b' },
  });
  listarProductos.mockResolvedValue([{
    idProducto: 'pizza-1',
    nombre: 'Pizza de prueba',
    descripcion: 'Producto de prueba',
    precio: 12,
    imagen: '/pizza.jpg',
    estado: true,
  }]);
  listarCategorias.mockResolvedValue([]);
  crearPedidoPublico.mockResolvedValue({
    codigo: '63a8c966-d607-4fbf-9e7d-6846a1655f8b', estado: 'Pendiente', total: 12, numOrden: 20,
  });
  consultarPedidoPublico.mockResolvedValue({
    estado: 'Pendiente',
    numOrden: 20, tipoEntrega: 'Para llevar', fecha: '2026-12-11T13:20:00',
  });
});

test('sincroniza los accesos del encabezado y flotante con el mismo carrito', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar Pizza de prueba al pedido' }));

  const accesos = await screen.findAllByRole('button', { name: /Abrir (mi pedido|carrito), 1 producto/ });
  expect(accesos).toHaveLength(2);

  fireEvent.click(accesos[1]);
  expect(await screen.findByRole('dialog', { name: 'Mi pedido' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar el carrito' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir mi pedido, 1 producto' }));
  expect(await screen.findByRole('dialog', { name: 'Mi pedido' })).toBeInTheDocument();
});

test('oculta el botón flotante cuando el carrito queda vacío', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar Pizza de prueba al pedido' }));
  fireEvent.click((await screen.findAllByRole('button', { name: /Abrir carrito, 1 producto/ }))[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: /Abrir carrito/ })).not.toBeInTheDocument());
});

test('guarda el número y celular del último pedido y carga seguimiento sin mostrar UUID', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar Pizza de prueba al pedido' }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir mi pedido, 1 producto' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar con el pedido' }));
  fireEvent.change(screen.getByLabelText(/Nombre completo/), { target: { value: 'Ana Prueba' } });
  fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: '987654321' } });
  fireEvent.change(screen.getByLabelText(/Dirección de entrega/), { target: { value: 'Jr. Ejemplo 123' } });
  fireEvent.click(screen.getByRole('button', { name: /Revisar pedido/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar pedido' }));

  await waitFor(() => expect(crearPedidoPublico).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(JSON.parse(localStorage.getItem('focarela_ultimo_seguimiento'))).toEqual({ numOrden: 20, telefono: '987654321' }));
  expect(screen.getByRole('dialog', { name: '¡Pedido registrado!' })).toBeInTheDocument();
  expect(screen.getByText('Guárdalo: con tu celular podrás seguirlo.')).toBeInTheDocument();
  expect(localStorage.getItem('focarela_ultimo_pedido_codigo')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Volver al menú' }));
  fireEvent.click(screen.getByRole('button', { name: 'Consultar seguimiento de pedido' }));
  expect(await screen.findByRole('dialog', { name: 'Seguimiento de pedido' })).toBeInTheDocument();
  expect(consultarPedidoPublico).toHaveBeenCalledWith(
    20, '987654321', expect.objectContaining({ signal: expect.any(AbortSignal) })
  );
});
