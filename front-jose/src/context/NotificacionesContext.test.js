import React from 'react';
import { fireEvent, render, screen, act } from '@testing-library/react';
import { NotificacionesProvider, useNotificar } from './NotificacionesContext';
import { nombreComprobante } from '../utils/descargaPdf';

function Acciones() {
  const notificar = useNotificar();
  return <>
    <button onClick={() => notificar('Pedido pagado correctamente.')}>Pago</button>
    <button onClick={() => notificar('Sin conexión.', 'error')}>Error</button>
  </>;
}

test('anuncia resultados, permite cerrar y retira los avisos de éxito', () => {
  jest.useFakeTimers();
  render(<NotificacionesProvider><Acciones /></NotificacionesProvider>);
  fireEvent.click(screen.getByText('Pago'));
  expect(screen.getByText('Pedido pagado correctamente.')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Error'));
  expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión.');
  fireEvent.click(screen.getAllByRole('button', { name: 'Cerrar notificación' })[1]);
  expect(screen.queryByText('Sin conexión.')).not.toBeInTheDocument();
  act(() => jest.advanceTimersByTime(4000));
  expect(screen.queryByText('Pedido pagado correctamente.')).not.toBeInTheDocument();
  jest.useRealTimers();
});

test('usa el número del pedido para nombrar el PDF', () => {
  expect(nombreComprobante('BOLETA', 20, 'interno')).toBe('Focarela-Boleta-PED-020.pdf');
});
