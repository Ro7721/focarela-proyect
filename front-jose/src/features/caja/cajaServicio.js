import { listarCajas } from '../../services/api/caja/apicaja';
import { listarVentas } from '../../services/api/venta/apiventa';
import { listarGastos } from '../../services/api/gasto/apigasto';
import { validarLista } from '../../utils/respuestas';
import { fechaLima, obtenerFecha, formatoHora, formatoOrden } from './cajaFormato';
import { normalizar, normalizarMetodo, sumarMontos, validarMonto } from './cajaCalculos';
import { mensajeError } from './cajaMensajes';

export async function consultarDatosCaja(fechaActual = fechaLima(), esAdmin = false) {
  const [resultadoVentas, resultadoCajas, resultadoGastos] = await Promise.allSettled([
    Promise.resolve().then(listarVentas),
    Promise.resolve().then(listarCajas),
    esAdmin ? Promise.resolve().then(listarGastos) : Promise.resolve(null),
  ]);

  let ventas = null;
  let errorVentas = '';
  try {
    if (resultadoVentas.status === 'rejected') throw resultadoVentas.reason;
    const lista = validarLista(resultadoVentas.value);
    ventas = lista
      .filter(venta => obtenerFecha(venta.fechaVenta) === fechaActual && normalizar(venta.estadoPago) === 'pagado')
      .map(venta => ({
        id: venta.idVenta,
        numeroPedido: formatoOrden(venta.numOrden),
        fecha: venta.fechaVenta,
        hora: formatoHora(venta.pedido?.fecha),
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
