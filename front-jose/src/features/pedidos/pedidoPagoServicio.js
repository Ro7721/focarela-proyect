import { crearVenta, actualizarVenta } from '../../services/api/venta/apiventa';
import { fechaActual, validarRespuesta } from './pedidoUtils';

export async function registrarPagoPedido(pedido, formulario, ventaExistente) {
  const payload = {
    idPedido: pedido.idPedido,
    fechaVenta: fechaActual().slice(0, 10),
    total: Number(pedido.total),
    metodoPago: formulario.metodoPago,
    estadoPago: 'PAGADO',
    tipoComprobante: formulario.comprobante.toUpperCase(),
    ...(formulario.comprobante === 'Ticket' ? {
      nombreCliente: pedido.nombreCliente || pedido.clienteNombre,
      dniCliente: formulario.dniCliente,
    } : {}),
    ...(formulario.comprobante === 'Factura' ? {
      razonSocialCliente: formulario.razonSocialCliente.trim(),
      rucCliente: formulario.rucCliente,
    } : {}),
  };
  const respuesta = ventaExistente?.idVenta
    ? await actualizarVenta(ventaExistente.idVenta, payload)
    : await crearVenta(payload);
  const venta = validarRespuesta(respuesta);
  if (!venta?.idVenta) throw new Error('El servidor no confirmó el pago del pedido.');
  return venta;
}

export async function recuperarComprobantePedido(pedido, formulario) {
  if (!pedido.ventaId) throw new Error('No se encontró la venta pagada asociada al pedido.');
  const payload = {
    idPedido: pedido.idPedido,
    estadoPago: 'PAGADO',
    tipoComprobante: formulario.comprobante.toUpperCase(),
    ...(formulario.comprobante === 'Ticket' ? {
      nombreCliente: pedido.nombreCliente || pedido.clienteNombre,
      dniCliente: formulario.dniCliente,
    } : {}),
    ...(formulario.comprobante === 'Factura' ? {
      razonSocialCliente: formulario.razonSocialCliente.trim(),
      rucCliente: formulario.rucCliente,
    } : {}),
  };
  return validarRespuesta(await actualizarVenta(pedido.ventaId, payload));
}
