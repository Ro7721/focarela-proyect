import React from 'react';
import CajaEstadoSistema from './CajaEstadoSistema';
import CajaIndicadores from './CajaIndicadores';
import CajaMediosPago from './CajaMediosPago';
import CajaOperacion from './CajaOperacion';
import CajaHistorial from './CajaHistorial';
import CajaModalCierre from './CajaModalCierre';
import CajaMovimientos from './CajaMovimientos';
import { formatoFecha } from './cajaFormato';

export default function CajaVista(props) {
  const {
    hoy, cargarDatos, cargando, cerrando, hayErrores, ultimaActualizacion,
    mensaje, setMensaje, errorVentas, errorGastos, errorCierres, ventasCargadas,
    ingresosHoy, totalGastosHoy, esAdmin, saldoFinal, ventasHoy, ticketPromedio,
    metodos, cierreHoy, cierresCargados, puedeCerrar, movimientos,
    movimientosFiltrados, busqueda, setBusqueda, filtroMetodo, setFiltroMetodo,
    cierresHistoricos, confirmarCierre, setConfirmarCierre, modalRef, cerrarCaja,
  } = props;
  const fecha = formatoFecha(hoy);

  return (
    <main className="caja-page">
      <CajaEstadoSistema
        fecha={fecha} cargarDatos={cargarDatos} cargando={cargando} cerrando={cerrando}
        hayErrores={hayErrores} ultimaActualizacion={ultimaActualizacion} mensaje={mensaje}
        setMensaje={setMensaje} errorVentas={errorVentas} errorGastos={errorGastos}
        errorCierres={errorCierres}
      />
      <CajaIndicadores
        cargando={cargando} ventasCargadas={ventasCargadas} ingresosHoy={ingresosHoy}
        errorVentas={errorVentas} totalGastosHoy={totalGastosHoy} esAdmin={esAdmin}
        saldoFinal={saldoFinal} ventasHoy={ventasHoy} ticketPromedio={ticketPromedio}
      />
      <section className="caja-grid">
        <CajaMediosPago
          ventasCargadas={ventasCargadas} cargando={cargando} metodos={metodos}
          ingresosHoy={ingresosHoy}
        />
        <CajaOperacion
          cierreHoy={cierreHoy} cierresCargados={cierresCargados}
          ventasCargadas={ventasCargadas} ingresosHoy={ingresosHoy}
          totalGastosHoy={totalGastosHoy} saldoFinal={saldoFinal} puedeCerrar={puedeCerrar}
          comenzarCierre={() => { setMensaje(null); setConfirmarCierre(true); }}
          cerrando={cerrando} esAdmin={esAdmin} cargando={cargando}
          hayErrores={hayErrores} ventasHoy={ventasHoy}
        />
      </section>
      <CajaMovimientos
        ventasCargadas={ventasCargadas} ventasHoy={ventasHoy} movimientos={movimientos}
        movimientosFiltrados={movimientosFiltrados} cargando={cargando} busqueda={busqueda}
        setBusqueda={setBusqueda} filtroMetodo={filtroMetodo}
        setFiltroMetodo={setFiltroMetodo} metodos={metodos}
      />
      <CajaHistorial
        cierresCargados={cierresCargados} cierresHistoricos={cierresHistoricos}
        cargando={cargando}
      />
      {confirmarCierre && (
        <CajaModalCierre
          ref={modalRef} fecha={fecha} ventasHoy={ventasHoy} ingresosHoy={ingresosHoy}
          totalGastosHoy={totalGastosHoy} saldoFinal={saldoFinal} cerrando={cerrando}
          puedeCerrar={puedeCerrar} cancelar={() => setConfirmarCierre(false)}
          confirmar={cerrarCaja}
          onCancel={evento => {
            evento.preventDefault();
            if (!cerrando) setConfirmarCierre(false);
          }}
        />
      )}
      <footer className="caja-footer">
        <span>FOCARELA · Gestión financiera</span>
        <span>Actualización cada 60 segundos · Horario de Perú</span>
      </footer>
    </main>
  );
}
