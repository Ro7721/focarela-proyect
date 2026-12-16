import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CheckoutModal from './CheckoutModal';

const props = {
  abierto: true,
  cerrar: jest.fn(),
  carrito: [{ id: 'p1', nombre: 'Pizza de prueba', precio: 20, cantidad: 2 }],
  total: 40,
  confirmar: jest.fn().mockResolvedValue(undefined),
};

beforeEach(() => {
  jest.clearAllMocks();
  props.confirmar.mockResolvedValue(undefined);
});

function completarFormulario() {
  fireEvent.change(screen.getByLabelText(/Nombre completo/), { target: { value: 'Ana Prueba' } });
  fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: '987654321' } });
  fireEvent.change(screen.getByLabelText(/Dirección de entrega/), { target: { value: 'Jr. Ejemplo 123' } });
}

test('revisa el pedido antes de enviarlo y conserva los datos al volver a editar', async () => {
  render(<CheckoutModal {...props} />);
  completarFormulario();
  fireEvent.click(screen.getByRole('button', { name: /Revisar pedido/ }));

  expect(await screen.findByRole('dialog', { name: 'Confirma tu pedido' })).toBeInTheDocument();
  expect(screen.getByText(/2 × Pizza de prueba/)).toBeInTheDocument();
  expect(screen.getByText(/Unitario:/)).toHaveTextContent(/20/);
  expect(screen.getByText('Delivery a domicilio')).toBeInTheDocument();
  expect(screen.getByText('Ana Prueba')).toBeInTheDocument();
  expect(screen.getByText('987654321')).toBeInTheDocument();
  expect(screen.getByText('Jr. Ejemplo 123')).toBeInTheDocument();
  expect(props.confirmar).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Volver a editar' }));
  expect(screen.getByLabelText(/Nombre completo/)).toHaveValue('Ana Prueba');
  expect(screen.getByLabelText(/Teléfono/)).toHaveValue('987654321');
  expect(screen.getByLabelText(/Dirección de entrega/)).toHaveValue('Jr. Ejemplo 123');

  fireEvent.click(screen.getByRole('button', { name: /Revisar pedido/ }));
  await act(async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar pedido' }));
  });
  expect(props.confirmar).toHaveBeenCalledWith({
    nombre: 'Ana Prueba', telefono: '987654321', direccion: 'Jr. Ejemplo 123', tipoEntrega: 'DELIVERY',
  });
});

test('el envío muestra carga y bloquea reenvíos mientras espera respuesta', async () => {
  let resolver;
  props.confirmar.mockReturnValue(new Promise(resolve => { resolver = resolve; }));
  render(<CheckoutModal {...props} />);
  completarFormulario();
  fireEvent.click(screen.getByRole('button', { name: /Revisar pedido/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar pedido' }));
  expect(screen.getByRole('button', { name: 'Registrando pedido…' })).toBeDisabled();
  expect(props.confirmar).toHaveBeenCalledTimes(1);
  await act(async () => { resolver(); });
});
