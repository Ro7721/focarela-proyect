import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, { useRef, useState } from 'react';

import './Caja.css';

import { useAuth } from '../../context/AuthContext';
import usePedidosStream from '../../hooks/usePedidosStream';
import CajaVista from './CajaVista';
import useCajaDatos from './useCajaDatos';
import useCierreCaja from './useCierreCaja';

function Caja() {
  const { usuario } = useAuth();

  const rol = String(usuario?.rol || '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');

  const esAdmin = [
    'ADMIN',
    'ADMINISTRADOR'
  ].includes(rol);

  const puedeConsultarCaja =
    esAdmin || rol === 'CAJERO';
  usePedidosStream(puedeConsultarCaja);

  const [cerrando, setCerrando] = useState(false);
  const [mensaje, setMensaje] = useAvisoResultado();
  const [busqueda, setBusqueda] = useState('');
  const [filtroMetodo, setFiltroMetodo] = useState('todos');
  const bloqueoCierre = useRef(false);

  const {
    hoy, movimientos, cierresHistoricos,
    totalGastosHoy, cargando, ventasCargadas, cierresCargados, setCierresCargados,
    errorVentas, errorGastos, errorCierres, ultimaActualizacion,
    cargarDatos, ingresosHoy, ventasHoy, ticketPromedio, saldoFinal,
    metodos, cierreHoy, hayErrores, puedeCerrar, movimientosFiltrados,
  } = useCajaDatos({
    esAdmin, puedeConsultarCaja, usuarioId: usuario?.idUsuario,
    cerrando, bloqueoCierre, busqueda, filtroMetodo,
  });
  const { confirmarCierre, setConfirmarCierre, modalRef, cerrarCaja } = useCierreCaja({
    puedeCerrar, hoy, usuarioId: usuario?.idUsuario, cargarDatos,
    ingresosHoy, totalGastosHoy, ventasHoy, setMensaje, setCierresCargados,
    bloqueoCierre, cerrando, setCerrando,
  });

  if (!puedeConsultarCaja) {
    return (
      <main className="caja-page">
        <section className="caja-card">
          <h1>Acceso no disponible</h1>

          <p>
            No tienes permisos para consultar
            el módulo de caja.
          </p>
        </section>
      </main>
    );
  }

  return (
    <CajaVista
      hoy={hoy} cargarDatos={cargarDatos} cargando={cargando} cerrando={cerrando}
      hayErrores={hayErrores} ultimaActualizacion={ultimaActualizacion} mensaje={mensaje}
      setMensaje={setMensaje} errorVentas={errorVentas} errorGastos={errorGastos}
      errorCierres={errorCierres} ventasCargadas={ventasCargadas}
      ingresosHoy={ingresosHoy} totalGastosHoy={totalGastosHoy} esAdmin={esAdmin}
      saldoFinal={saldoFinal} ventasHoy={ventasHoy} ticketPromedio={ticketPromedio}
      metodos={metodos} cierreHoy={cierreHoy} cierresCargados={cierresCargados}
      puedeCerrar={puedeCerrar} movimientos={movimientos}
      movimientosFiltrados={movimientosFiltrados} busqueda={busqueda}
      setBusqueda={setBusqueda} filtroMetodo={filtroMetodo} setFiltroMetodo={setFiltroMetodo}
      cierresHistoricos={cierresHistoricos} confirmarCierre={confirmarCierre}
      setConfirmarCierre={setConfirmarCierre} modalRef={modalRef} cerrarCaja={cerrarCaja}
    />
  );
}

export default Caja;
