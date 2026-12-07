import React, { forwardRef } from 'react';
import Button from '../../components/ui/Button';
import { soles } from './cajaFormato';

const CajaModalCierre = forwardRef(function CajaModalCierre({
  fecha,
  ventasHoy,
  ingresosHoy,
  totalGastosHoy,
  saldoFinal,
  cerrando,
  puedeCerrar,
  cancelar,
  confirmar,
  onCancel,
}, ref) {
  return (
    <dialog
      ref={ref}
      className="caja-modal"
      aria-labelledby="caja-modal-titulo"
      aria-describedby="caja-modal-descripcion"
      onCancel={onCancel}
    >
      <div className="caja-modal-icon" aria-hidden="true">S/</div>
      <h2 id="caja-modal-titulo">Confirmar cierre de caja</h2>
      <p id="caja-modal-descripcion">Verifica los importes correspondientes al {fecha} antes de continuar.</p>
      <div className="caja-modal-resumen">
        <div><span>Ventas pagadas</span><strong>{ventasHoy}</strong></div>
        <div><span>Ingresos</span><strong className="verde">{soles(ingresosHoy)}</strong></div>
        <div><span>Egresos</span><strong className="rojo">{soles(totalGastosHoy)}</strong></div>
        <div className="caja-resumen-total"><span>Saldo neto</span><strong>{soles(saldoFinal)}</strong></div>
      </div>
      <div className="caja-modal-aviso">
        Se registrará el balance diario en el historial. Comprueba que todas las operaciones del día estén registradas.
      </div>
      <div className="caja-modal-actions">
        <Button type="button" className="caja-btn caja-btn-secondary" onClick={cancelar} disabled={cerrando} autoFocus>
          Cancelar
        </Button>
        <Button type="button" className="caja-btn caja-btn-primary" onClick={confirmar} disabled={!puedeCerrar || cerrando}>
          {cerrando ? 'Registrando...' : 'Confirmar cierre'}
        </Button>
      </div>
    </dialog>
  );
});

export default CajaModalCierre;
