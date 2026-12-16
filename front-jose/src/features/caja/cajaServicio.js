import { listarCajas } from '../../services/api/caja/apicaja';
import { listarVentas } from '../../services/api/venta/apiventa';
import { listarPedidos } from '../../services/api/pedido/apipedido';
import { listarClientes } from '../../services/api/cliente/apicliente';
import { listarGastos } from '../../services/api/gasto/apigasto';
import { validarLista } from '../../utils/respuestas';
import { fechaLima, obtenerFecha, formatoHora, formatoOrden } from './cajaFormato';
import { normalizar, normalizarMetodo, sumarMontos, validarMonto } from './cajaCalculos';
import { mensajeError } from './cajaMensajes';

const listaOpcional = resultado => {
  if (resultado.status !== 'fulfilled') return [];
  try {
    const lista = validarLista(resultado.value);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

export async function consultarDatosCaja(fechaActual = fechaLima(), esAdmin = false) {
  const [resultadoVentas, resultadoCajas, resultadoGastos, resultadoPedidos, resultadoClientes] = await Promise.allSettled([
    Promise.resolve().then(listarVentas),
    Promise.resolve().then(listarCajas),
    esAdmin ? Promise.resolve().then(listarGastos) : Promise.resolve(null),
    Promise.resolve().then(listarPedidos),
    Promise.resolve().then(listarClientes),
  ]);

  const pedidos = listaOpcional(resultadoPedidos);
  const clientes = listaOpcional(resultadoClientes);
  const clientesPorId = new Map(clientes.map(cliente => [String(cliente.idCliente), cliente]));
  const pedidosPorId = new Map(pedidos.map(pedido => [String(pedido.idPedido), pedido]));

  let ventas = null;
  let errorVentas = '';
  try {
    if (resultadoVentas.status === 'rejected') throw resultadoVentas.reason;
    const lista = validarLista(resultadoVentas.value);
    const ventasConClienteYFecha = lista.map(venta => {
      const pedido = pedidosPorId.get(String(venta.idPedido));
      const cliente = clientesPorId.get(String(pedido?.idCliente));
      return { ...venta, nombreCliente: cliente?.nombre || pedido?.clienteNombre || pedido?.cliente?.nombre || '',
        fechaPedido: pedido?.fecha || '' };
    });
    ventas = ventasConClienteYFecha
      .filter(venta => obtenerFecha(venta.fechaVenta) === fechaActual && normalizar(venta.estadoPago) === 'pagado')
      .map(venta => ({
        id: venta.idVenta,
        numeroPedido: formatoOrden(venta.numOrden),
        fecha: venta.fechaVenta,
        fechaPedido: venta.fechaPedido || venta.pedido?.fecha || '',
        hora: formatoHora(venta.fechaPedido || venta.pedido?.fecha),
        cliente: venta.nombreCliente || venta.pedido?.cliente?.nombre || venta.cliente?.nombre
          || venta.comprobante?.nombreCliente || '',
        concepto: 'Venta de pedido',
        metodo: normalizarMetodo(venta.metodoPago),
        monto: validarMonto(venta.total),
      }))
      .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  } catch (error) {
    errorVentas = mensajeError(error);
  }

  let cierres = null;
  let errorCierres = '';
  try {
    if (resultadoCajas.status === 'rejected') throw resultadoCajas.reason;
    cierres = [...validarLista(resultadoCajas.value)]
      .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  } catch (error) {
    errorCierres = mensajeError(error);
  }

  let totalGastosHoy = null;
  let errorGastos = '';
  if (esAdmin) {
    try {
      if (resultadoGastos.status === 'rejected') throw resultadoGastos.reason;
      const gastos = validarLista(resultadoGastos.value)
        .filter(gasto => obtenerFecha(gasto.fecha) === fechaActual);
      totalGastosHoy = sumarMontos(gastos.map(gasto => validarMonto(gasto.monto)));
    } catch (error) {
      errorGastos = mensajeError(error);
    }
  }

  return { ventas, errorVentas, cierres, errorCierres, totalGastosHoy, errorGastos };
}
