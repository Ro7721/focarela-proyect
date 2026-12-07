import { crearCaja, listarCajas } from '../../services/api/caja/apicaja';
import { listarVentas } from '../../services/api/venta/apiventa';
import { listarGastos } from '../../services/api/gasto/apigasto';
import { validarLista, validarRespuesta } from '../../utils/respuestas';
import { fechaLima, obtenerFecha } from './cajaFormato';
import { normalizar, sumarMontos, validarMonto, estaCerrada } from './cajaCalculos';

export async function verificarYRegistrarCierre({ hoy, usuarioId, ingresosHoy, totalGastosHoy, ventasHoy }) {
  const cajas = validarLista(await listarCajas());
  if (cajas.some(caja => obtenerFecha(caja.fecha) === hoy && estaCerrada(caja))) {
    return { tipo: 'caja_existente' };
  }
  const [ventasData, gastosData] = await Promise.all([listarVentas(), listarGastos()]);
  const ventasPagadas = validarLista(ventasData).filter(venta =>
    obtenerFecha(venta.fechaVenta) === hoy && normalizar(venta.estadoPago) === 'pagado');
  const gastosDelDia = validarLista(gastosData).filter(gasto => obtenerFecha(gasto.fecha) === hoy);
  const ingresosActuales = sumarMontos(ventasPagadas.map(venta => validarMonto(venta.total)));
  const egresosActuales = sumarMontos(gastosDelDia.map(gasto => validarMonto(gasto.monto)));
  if (ingresosActuales !== ingresosHoy || egresosActuales !== totalGastosHoy
    || ventasPagadas.length !== ventasHoy || fechaLima() !== hoy) {
    return { tipo: 'datos_cambiados' };
  }
  const respuesta = await crearCaja({
    idUsuario: usuarioId,
    fecha: hoy,
    totalIngresos: ingresosActuales,
    totalEgresos: egresosActuales,
    saldoFinal: sumarMontos([ingresosActuales, -egresosActuales]),
    estado: true,
  });
  validarRespuesta(respuesta, 'No se pudo registrar el cierre.');
  return { tipo: 'creado' };
}
