import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { consultarDatosCaja } from './cajaServicio';
import { fechaLima, obtenerFecha } from './cajaFormato';
import { normalizar, sumarMontos, calcularMetodos, estaCerrada } from './cajaCalculos';

export default function useCajaDatos({ esAdmin, puedeConsultarCaja, usuarioId, cerrando, bloqueoCierre, busqueda, filtroMetodo }) {
  const [hoy, setHoy] = useState(fechaLima);
  const [movimientos, setMovimientos] = useState([]);
  const [cierresHistoricos, setCierresHistoricos] = useState([]);
  const [totalGastosHoy, setTotalGastosHoy] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [ventasCargadas, setVentasCargadas] = useState(false);
  const [cierresCargados, setCierresCargados] = useState(false);
  const [errorVentas, setErrorVentas] = useState('');
  const [errorGastos, setErrorGastos] = useState('');
  const [errorCierres, setErrorCierres] = useState('');
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);
  const bloqueoCarga = useRef(false);
  const fechaCargada = useRef(null);

  const cargarDatos = useCallback(async () => {
    if (!puedeConsultarCaja || bloqueoCarga.current) return;
    bloqueoCarga.current = true;
    setCargando(true);
    const fechaActual = fechaLima();
    setHoy(fechaActual);
    if (fechaCargada.current !== fechaActual) {
      setMovimientos([]);
      setTotalGastosHoy(null);
      setVentasCargadas(false);
      fechaCargada.current = fechaActual;
    }
    try {
      const resultado = await consultarDatosCaja(fechaActual, esAdmin);
      if (resultado.ventas) {
        setMovimientos(resultado.ventas); setVentasCargadas(true); setErrorVentas('');
      } else setErrorVentas(resultado.errorVentas);
      if (resultado.cierres) {
        setCierresHistoricos(resultado.cierres); setCierresCargados(true); setErrorCierres('');
      } else setErrorCierres(resultado.errorCierres);
      if (esAdmin && resultado.errorGastos) {
        setTotalGastosHoy(null); setErrorGastos(resultado.errorGastos);
      } else {
        setTotalGastosHoy(resultado.totalGastosHoy); setErrorGastos('');
      }
      setUltimaActualizacion(new Date());
    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }
  }, [esAdmin, puedeConsultarCaja]);

  useEffect(() => {
    if (!puedeConsultarCaja) return undefined;
    cargarDatos();
    const actualizar = () => {
      if (!document.hidden && !bloqueoCierre.current) cargarDatos();
    };
    const intervalo = window.setInterval(actualizar, 300000);
    window.addEventListener('focarela:pedidos-actualizados', actualizar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focarela:pedidos-actualizados', actualizar);
    };
  }, [cargarDatos, puedeConsultarCaja, bloqueoCierre]);

  const ingresosHoy = sumarMontos(movimientos.map(movimiento => movimiento.monto));
  const ventasHoy = movimientos.length;
  const ticketPromedio = ventasHoy > 0 ? ingresosHoy / ventasHoy : 0;
  const saldoFinal = ventasCargadas && totalGastosHoy !== null
    ? sumarMontos([ingresosHoy, -totalGastosHoy]) : null;
  const metodos = calcularMetodos(movimientos);
  const cierreHoy = cierresHistoricos.find(caja => obtenerFecha(caja.fecha) === hoy && estaCerrada(caja));
  const hayErrores = Boolean(errorVentas || errorGastos || errorCierres);
  const puedeCerrar = esAdmin && Boolean(usuarioId) && ventasCargadas && cierresCargados
    && totalGastosHoy !== null && !hayErrores && !cierreHoy && !cargando && !cerrando
    && (ventasHoy > 0 || totalGastosHoy > 0);
  const movimientosFiltrados = useMemo(() => movimientos.filter(movimiento => {
    const coincideBusqueda = [movimiento.numeroPedido, movimiento.concepto, movimiento.metodo,
      movimiento.cliente, movimiento.fecha, movimiento.fechaPedido, movimiento.hora]
      .some(valor => normalizar(valor).includes(normalizar(busqueda)));
    return coincideBusqueda && (filtroMetodo === 'todos' || movimiento.metodo === filtroMetodo);
  }), [movimientos, busqueda, filtroMetodo]);

  return {
    hoy, setHoy, movimientos, setMovimientos, cierresHistoricos, setCierresHistoricos,
    totalGastosHoy, setTotalGastosHoy, cargando, ventasCargadas, setVentasCargadas,
    cierresCargados, setCierresCargados, errorVentas, errorGastos, errorCierres,
    ultimaActualizacion, cargarDatos, ingresosHoy, ventasHoy, ticketPromedio,
    saldoFinal, metodos, cierreHoy, hayErrores, puedeCerrar, movimientosFiltrados,
  };
}
