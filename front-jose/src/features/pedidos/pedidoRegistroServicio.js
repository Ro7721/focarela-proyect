import { crearCliente } from '../../services/api/cliente/apicliente';
import { crearPedido } from '../../services/api/pedido/apipedido';
import { crearVenta } from '../../services/api/venta/apiventa';
import { fechaActual, validarRespuesta } from './pedidoUtils';

export async function registrarPedidoYVenta({
  formulario, clienteIdInicial, clienteNuevo, usuarioId, carrito,
  totalCentimos, nombreClienteActual, alCrearCliente,
  alEnviarSolicitud, alGuardarPedido,
}) {
  let pedidoGuardado = null;
  let solicitudEnviada = false;
  try {
    let clienteId = clienteIdInicial;
    if (clienteNuevo) {
      const respuestaCliente = await crearCliente({
        nombre: formulario.nombreClienteNuevo.trim(),
        telefono: formulario.telefonoClienteNuevo,
      });
      const cliente = validarRespuesta(respuestaCliente);
      if (!cliente?.idCliente) throw new Error('No se recibió el identificador del cliente.');
      clienteId = cliente.idCliente;
      alCrearCliente(cliente, clienteId);
    }

    solicitudEnviada = true;
    alEnviarSolicitud?.();
    const respuestaPedido = await crearPedido({
      idCliente: clienteId,
      idUsuario: usuarioId,
      estado: 'Pendiente',
      tipoEntrega: formulario.tipo,
      metodoPago: formulario.metodoPago,
      referencia: formulario.referencia.trim() || null,
      detalles: carrito.map(producto => ({
        idProducto: producto.idProducto,
        cantidad: producto.cantidad,
      })),
    });
    const pedido = validarRespuesta(respuestaPedido);
    if (!pedido?.idPedido) throw new Error('No se pudo confirmar el registro del pedido.');
    pedidoGuardado = pedido;
    alGuardarPedido?.(pedido);

    const totalBackend = Number(pedido.total);
    if (pedido.total == null || !Number.isFinite(totalBackend) || totalBackend <= 0) {
      throw new Error('El servidor no devolvió un total válido.');
    }
    if (Math.round(totalBackend * 100) !== totalCentimos) {
      throw new Error('El precio del pedido cambió. Revisa el cobro en Caja.');
    }

    const respuestaVenta = await crearVenta({
      idPedido: pedido.idPedido,
      fechaVenta: fechaActual().slice(0, 10),
      total: totalBackend,
      metodoPago: formulario.metodoPago,
      estadoPago: 'PAGADO',
      tipoComprobante: formulario.comprobante.toUpperCase(),
      ...(formulario.comprobante === 'Ticket' ? {
        nombreCliente: nombreClienteActual,
        dniCliente: formulario.dniCliente,
      } : {}),
      ...(formulario.comprobante === 'Factura' ? {
        razonSocialCliente: formulario.razonSocialCliente.trim(),
        rucCliente: formulario.rucCliente,
      } : {}),
    });
    const venta = validarRespuesta(respuestaVenta);
    const idVenta = venta?.idVenta || venta?.venta?.idVenta || venta?.data?.idVenta;
    if (!idVenta) throw new Error('No se pudo confirmar el registro de la venta.');
    return { pedido, idVenta, totalBackend };
  } catch (error) {
    if (error && typeof error === 'object') {
      error.pedidoGuardado = pedidoGuardado;
      error.solicitudEnviada = solicitudEnviada;
    }
    throw error;
  }
}
