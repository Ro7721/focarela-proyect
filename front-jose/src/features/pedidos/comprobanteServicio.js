import { listarVentas } from '../../services/api/venta/apiventa';
import { obtenerComprobantePorVenta, abrirPdfComprobante } from '../../services/api/comprobante/apicomprobante';
import { normalizar, validarLista, validarRespuesta } from './pedidoUtils';

export async function consultarComprobantePedido(pedido) {
  let idVenta = pedido.idVenta || pedido.venta?.idVenta;
  if (!idVenta) {
    const ventas = validarLista(await listarVentas());
    const venta = ventas.find(item =>
      String(item.idPedido) === String(pedido.idPedido)
      && normalizar(item.estadoPago) === 'pagado');
    idVenta = venta?.idVenta;
  }
  if (!idVenta) throw new Error('Este pedido todavía no tiene una venta pagada asociada.');
  const documento = validarRespuesta(await obtenerComprobantePorVenta(idVenta));
  if (!documento?.idComprobante) throw new Error('El comprobante todavía no está disponible.');
  return { ...documento, numOrden: pedido.numOrden };
}

export function obtenerPdfComprobante(idComprobante, descargar) {
  return abrirPdfComprobante(idComprobante, descargar);
}
