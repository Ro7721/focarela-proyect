import React from 'react';
import Button from '../../components/ui/Button';
import { soles } from './cajaFormato';

export default function CajaOperacion({
  cierreHoy,
  cierresCargados,
  ventasCargadas,
  ingresosHoy,
  totalGastosHoy,
  saldoFinal,
  puedeCerrar,
  comenzarCierre,
  cerrando,
  esAdmin,
  cargando,
  hayErrores,
  ventasHoy,
}) {
  return (
    <article className="caja-card">
      <div className="caja-card-heading">
        <h3>Operaciones de caja</h3>
        <p>Registra el balance financiero del día.</p>
      </div>
      <div className="caja-estado-panel">
        <span>Estado del cierre diario</span>
        <strong className={`caja-estado ${cierreHoy ? 'cerrado' : 'pendiente'}`}>
          {!cierresCargados ? 'Sin verificar' : cierreHoy ? 'Cerrado' : 'Pendiente de cierre'}
        </strong>
      </div>
      <div className="caja-resumen">
        <div><span>Ingresos</span><strong>{ventasCargadas ? soles(ingresosHoy) : '—'}</strong></div>
        <div><span>Egresos</span><strong>{soles(totalGastosHoy)}</strong></div>
        <div className="caja-resumen-total"><span>Saldo neto</span><strong>{soles(saldoFinal)}</strong></div>
      </div>
      <Button type="button" className="cierre-btn" disabled={!puedeCerrar} onClick={comenzarCierre}>
        {cerrando ? 'Registrando cierre...' : cierreHoy ? 'Caja cerrada' : 'Realizar cierre diario'}
      </Button>
      <p className="cierre-nota">
        {!esAdmin
          ? 'El administrador debe realizar el cierre porque tiene acceso a los egresos.'
          : cierreHoy
            ? 'Ya existe un cierre registrado para esta fecha.'
            : cargando
              ? 'Espera mientras se actualiza la información.'
              : hayErrores || !cierresCargados
                ? 'Verifica la información antes de realizar el cierre.'
                : ventasHoy === 0 && totalGastosHoy === 0
                  ? 'No hay ingresos ni egresos registrados hoy.'
                  : 'Revisa los importes antes de confirmar. Solo se permite un cierre diario.'}
      </p>
    </article>
  );
}
