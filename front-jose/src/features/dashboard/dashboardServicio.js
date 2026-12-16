import { listarPedidos } from '../../services/api/pedido/apipedido';
import { listarClientes } from '../../services/api/cliente/apicliente';
import { listarVentas } from '../../services/api/venta/apiventa';
import { validarLista } from '../../utils/respuestas';
import { mensajeError } from './dashboardUtils';

export async function consultarDashboard(puedeVerVentas) {
  const [pedidosResult, clientesResult, ventasResult] = await Promise.allSettled([
    listarPedidos(), listarClientes(), puedeVerVentas ? listarVentas() : Promise.resolve([]),
  ]);
  const datos = { pedidos: null, ventas: null, errorPedidos: '', errorVentas: '', errorClientes: '' };
  let clientes = [];
  try {
    if (clientesResult.status === 'rejected') throw clientesResult.reason;
    clientes = validarLista(clientesResult.value);
  } catch (_error) {
    datos.errorClientes = 'No se pudieron actualizar los datos de los clientes.';
  }
  try {
    if (pedidosResult.status === 'rejected') throw pedidosResult.reason;
    const clientesPorId = new Map(clientes.map(cliente => [String(cliente.idCliente), cliente]));
    datos.pedidos = validarLista(pedidosResult.value).map(pedido => {
      const cliente = clientesPorId.get(String(pedido.idCliente));
      return {
        ...pedido,
        cliente: cliente?.nombre || pedido.clienteNombre || pedido.cliente?.nombre || 'Cliente no identificado',
        telefono: cliente?.telefono || pedido.telefono || pedido.cliente?.telefono || null,
      };
    }).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  } catch (error) {
    datos.errorPedidos = mensajeError(error);
  }
  if (puedeVerVentas) {
    try {
      if (ventasResult.status === 'rejected') throw ventasResult.reason;
      datos.ventas = validarLista(ventasResult.value);
      const ventaPorPedido = new Map(datos.ventas.map(venta => [String(venta.idPedido), venta]));
      if (Array.isArray(datos.pedidos)) {
        datos.pedidos = datos.pedidos.map(pedido => {
          const venta = ventaPorPedido.get(String(pedido.idPedido));
          return { ...pedido, estadoPago: venta?.estadoPago || null,
            ventaId: venta?.idVenta || null,
            comprobanteDisponible: venta?.comprobanteDisponible };
        });
      }
    } catch (error) {
      datos.errorVentas = mensajeError(error);
    }
  } else datos.ventas = [];
  return datos;
}
