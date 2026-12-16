import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import OrderTrackingModal from './OrderTrackingModal';
import { consultarPedidoPublico } from '../../../services/api/pedido/apipedido';

jest.mock('../../../services/api/pedido/apipedido', () => ({ consultarPedidoPublico: jest.fn() }));

const pedido = {
  numOrden: 20,
  estado: 'En cocina',
  tipoEntrega: 'Para llevar',
  fecha: '2026-12-11T13:20:00Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
  localStorage.clear();
  consultarPedidoPublico.mockResolvedValue(pedido);
});

test('precarga el número y celular guardados y muestra solo los datos mínimos', async () => {
  localStorage.setItem('focarela_ultimo_seguimiento', JSON.stringify({ numOrden: 20, telefono: '987654321' }));
  render(<OrderTrackingModal abierto cerrar={jest.fn()} />);

  expect(consultarPedidoPublico).toHaveBeenCalledWith(20, '987654321', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  expect(await screen.findByText('20')).toBeInTheDocument();
  expect(screen.getAllByText('En cocina')).toHaveLength(2);
  expect(screen.getByText('Recojo en tienda')).toBeInTheDocument();
  expect(screen.getByText(/11 dic\.? 2026, 8:20 a\. m\./)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument();
  expect(screen.getByText(/Última actualización:/)).toBeInTheDocument();
  expect(screen.queryByText(/UUID|Código de seguimiento|Copiar código/i)).not.toBeInTheDocument();
});

test('valida el celular y presenta el mensaje genérico para datos que no coinciden', async () => {
  const error = new Error('not found');
  error.response = { status: 404 };
  consultarPedidoPublico.mockRejectedValueOnce(error);
  render(<OrderTrackingModal abierto cerrar={jest.fn()} />);
  fireEvent.change(screen.getByLabelText('N° de pedido'), { target: { value: '20' } });
  fireEvent.change(screen.getByLabelText('Celular'), { target: { value: '123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Consultar' }));
  expect(await screen.findByText('Ingresa un celular válido de 9 dígitos que empiece con 9.')).toBeInTheDocument();
  expect(consultarPedidoPublico).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Celular'), { target: { value: '987654321' } });
  fireEvent.click(screen.getByRole('button', { name: 'Consultar' }));
  expect(await screen.findByText('No encontramos un pedido con esos datos.')).toBeInTheDocument();
});

test('respeta Retry-After y se actualiza cada 60 segundos hasta Entregado', async () => {
  jest.useFakeTimers();
  const limite = new Error('Rate limited');
  limite.response = { status: 429, headers: new Headers({ 'Retry-After': '3' }) };
  consultarPedidoPublico.mockRejectedValueOnce(limite).mockResolvedValueOnce(pedido)
    .mockResolvedValueOnce({ ...pedido, estado: 'Entregado' });

  localStorage.setItem('focarela_ultimo_seguimiento', JSON.stringify({ numOrden: 20, telefono: '987654321' }));
  render(<OrderTrackingModal abierto cerrar={jest.fn()} />);
  await act(async () => { await Promise.resolve(); });
  expect(consultarPedidoPublico).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Alcanzaste el límite temporal/)).toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(2999); });
  expect(consultarPedidoPublico).toHaveBeenCalledTimes(1);
  await act(async () => { jest.advanceTimersByTime(1); await Promise.resolve(); });
  expect(consultarPedidoPublico).toHaveBeenCalledTimes(2);
  await act(async () => { jest.advanceTimersByTime(60_000); await Promise.resolve(); });
  expect(consultarPedidoPublico).toHaveBeenCalledTimes(3);
  expect(await screen.findByText(/El pedido fue entregado/)).toBeInTheDocument();
  await act(async () => { jest.advanceTimersByTime(120_000); });
  expect(consultarPedidoPublico).toHaveBeenCalledTimes(3);
});

test('permite consultar otro pedido', async () => {
  localStorage.setItem('focarela_ultimo_seguimiento', JSON.stringify({ numOrden: 20, telefono: '987654321' }));
  render(<OrderTrackingModal abierto cerrar={jest.fn()} />);
  await screen.findByText('20');
  fireEvent.click(screen.getByRole('button', { name: 'Consultar otro pedido' }));
  expect(screen.getByLabelText('N° de pedido').value).toBe('');
  expect(screen.getByLabelText('Celular')).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Consultar' })).toBeInTheDocument();
});
