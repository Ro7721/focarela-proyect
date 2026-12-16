import { crearVenta, actualizarVenta } from '../../services/api/venta/apiventa';
import { registrarPagoPedido, recuperarComprobantePedido } from './pedidoPagoServicio';

jest.mock('../../services/api/venta/apiventa', () => ({
  crearVenta: jest.fn(),
  actualizarVenta: jest.fn(),
}));

describe('pedidoPagoServicio', () => {
  beforeEach(() => jest.clearAllMocks());

  const pedido = { idPedido: 'pedido-1', ventaId: 'venta-1', total: 24, nombreCliente: 'Cliente Prueba' };
  const formulario = { metodoPago: 'Yape/Plin', comprobante: 'Ticket', dniCliente: '12345678' };

  test('actualiza la venta pendiente existente al confirmar el pago', async () => {
    actualizarVenta.mockResolvedValue({ idVenta: 'venta-1', estadoPago: 'PAGADO' });

    const venta = await registrarPagoPedido(pedido, formulario, { idVenta: 'venta-1' });

    expect(venta.idVenta).toBe('venta-1');
    expect(crearVenta).not.toHaveBeenCalled();
    expect(actualizarVenta).toHaveBeenCalledWith('venta-1', expect.objectContaining({
      idPedido: 'pedido-1', estadoPago: 'PAGADO', metodoPago: 'Yape/Plin',
      tipoComprobante: 'TICKET', nombreCliente: 'Cliente Prueba', dniCliente: '12345678',
      fechaVenta: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    }));
  });

  test('crea una sola venta cuando todavía no existe', async () => {
    crearVenta.mockResolvedValue({ idVenta: 'venta-nueva', estadoPago: 'PAGADO' });

    await registrarPagoPedido({ ...pedido, ventaId: null }, formulario, null);

    expect(crearVenta).toHaveBeenCalledTimes(1);
    expect(actualizarVenta).not.toHaveBeenCalled();
  });

  test('recupera el comprobante sobre la venta pagada sin crear otra venta', async () => {
    actualizarVenta.mockResolvedValue({ idVenta: 'venta-1', estadoPago: 'PAGADO' });

    await recuperarComprobantePedido(pedido, { ...formulario, comprobante: 'Boleta' });

    expect(actualizarVenta).toHaveBeenCalledWith('venta-1', expect.objectContaining({
      idPedido: 'pedido-1', estadoPago: 'PAGADO', tipoComprobante: 'BOLETA',
    }));
    expect(crearVenta).not.toHaveBeenCalled();
  });
});
