import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Cocina from './Cocina';
import { NotificacionesProvider } from '../../context/NotificacionesContext';
import { actualizarPedido, listarPedidos } from '../../services/api/pedido/apipedido';

jest.mock('../../services/api/pedido/apipedido', () => ({
  actualizarPedido: jest.fn(),
  listarPedidos: jest.fn(),
}));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ usuario: { rol: 'COCINA' } }) }));
jest.mock('../../hooks/usePedidosStream', () => () => 'en-vivo');

const pedido = {
  idPedido: 'pedido-1',
  numOrden: 42,
  estado: 'Pendiente',
  clienteNombre: 'Cliente',
  detalles: [],
  total: 18,
};
let pedidoActual;

beforeEach(() => {
  jest.clearAllMocks();
  pedidoActual = { ...pedido };
  listarPedidos.mockImplementation(async () => [pedidoActual]);
  actualizarPedido.mockImplementation(async (_id, datos) => {
    pedidoActual = { ...pedidoActual, estado: datos.estado };
    return pedidoActual;
  });
});

test('cancelar o cerrar con Escape no llama al backend', async () => {
  render(<NotificacionesProvider><Cocina /></NotificacionesProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar preparación' }));
  expect(screen.getByRole('dialog', { name: '¿Iniciar preparación?' })).toHaveTextContent(
    'Confirma para comenzar a preparar este pedido.'
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(actualizarPedido).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Iniciar preparación' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(actualizarPedido).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('confirma el avance y actualiza la tarjeta después de éxito', async () => {
  render(<NotificacionesProvider><Cocina /></NotificacionesProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar preparación' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => expect(actualizarPedido).toHaveBeenCalledWith('pedido-1', { estado: 'En cocina' }));
  expect(await screen.findByText('Preparación del pedido iniciada correctamente. N.º 42')).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Marcar listo' })).toBeInTheDocument();
});

test('ante un error conserva el pedido pendiente y mantiene visible el mensaje', async () => {
  actualizarPedido.mockRejectedValueOnce(new Error('Sin conexión'));
  render(<NotificacionesProvider><Cocina /></NotificacionesProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar preparación' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: '¿Iniciar preparación?' })).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Iniciar preparación' })).toBeInTheDocument();
});

test('ignora clics repetidos mientras el servidor confirma', async () => {
  let resolver;
  actualizarPedido.mockImplementationOnce(() => new Promise(resolve => { resolver = resolve; }));
  render(<NotificacionesProvider><Cocina /></NotificacionesProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar preparación' }));
  const confirmar = screen.getByRole('button', { name: 'Confirmar' });
  fireEvent.click(confirmar);
  fireEvent.click(confirmar);
  expect(actualizarPedido).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/Preparación del pedido iniciada correctamente/)).not.toBeInTheDocument();
  await act(async () => resolver({ estado: 'En cocina' }));
  expect(await screen.findByText(/Preparación del pedido iniciada correctamente/)).toBeInTheDocument();
});
