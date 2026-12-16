import React from 'react';
import Modal from './ModalPedido';
import { formatoOrden, soles } from './pedidoUtils';

export default function ModalCobroPedido({ pedido, modo, formulario, cambiarCampo, errores, procesando, error, cerrar, confirmar }) {
  if (!pedido) return null;
  return <Modal titulo={`${modo === 'recuperar' ? 'Recuperar comprobante de' : 'Cobrar'} ${formatoOrden(pedido.numOrden)}`} cerrar={cerrar} ocupado={procesando}>
    <p className="pedido-modal-descripcion">{modo === 'recuperar'
      ? 'La venta ya está pagada. Completa los datos para volver a emitir el comprobante sin cobrar nuevamente.'
      : 'Confirma el pago y los datos del comprobante antes de continuar.'}</p>
    <div className="pedido-modal-total"><span>Total del pedido</span><strong>{soles(pedido.total)}</strong></div>
    {modo !== 'recuperar' && <div className="form-field">
      <label htmlFor="cobro-metodo">Método de pago</label>
      <select id="cobro-metodo" value={formulario.metodoPago} onChange={e => cambiarCampo('metodoPago', e.target.value)}>
        <option>Efectivo</option><option>Tarjeta</option><option>Yape/Plin</option><option>Transferencia</option>
      </select>
    </div>}
    <div className="form-field">
      <label htmlFor="cobro-comprobante">Comprobante</label>
      <select id="cobro-comprobante" value={formulario.comprobante} onChange={e => cambiarCampo('comprobante', e.target.value)}>
        <option>Boleta</option><option>Ticket</option><option>Factura</option>
      </select>
    </div>
    {formulario.comprobante === 'Ticket' && <div className="form-field">
      <label htmlFor="cobro-dni">DNI del cliente *</label>
      <input id="cobro-dni" inputMode="numeric" maxLength={8} value={formulario.dniCliente}
        onChange={e => cambiarCampo('dniCliente', e.target.value.replace(/\D/g, '').slice(0, 8))} />
      {errores.dniCliente && <small className="campo-error">{errores.dniCliente}</small>}
    </div>}
    {formulario.comprobante === 'Factura' && <>
      <div className="form-field"><label htmlFor="cobro-ruc">RUC *</label>
        <input id="cobro-ruc" inputMode="numeric" maxLength={11} value={formulario.rucCliente}
          onChange={e => cambiarCampo('rucCliente', e.target.value.replace(/\D/g, '').slice(0, 11))} />
        {errores.rucCliente && <small className="campo-error">{errores.rucCliente}</small>}
      </div>
      <div className="form-field"><label htmlFor="cobro-razon">Razón social *</label>
        <input id="cobro-razon" maxLength={150} value={formulario.razonSocialCliente}
          onChange={e => cambiarCampo('razonSocialCliente', e.target.value)} />
        {errores.razonSocialCliente && <small className="campo-error">{errores.razonSocialCliente}</small>}
      </div>
    </>}
    {procesando && <p className="pedido-procesando" role="status"><span className="pedido-spinner" />Procesando pago…</p>}
    {error && <div className="pedido-aviso error" role="alert">{error}</div>}
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" disabled={procesando} onClick={cerrar}>Cancelar</button>
      <button type="button" className="btn-primary" disabled={procesando} onClick={confirmar}>
        {procesando ? 'Procesando…' : modo === 'recuperar' ? 'Recuperar comprobante' : 'Confirmar pago'}
      </button>
    </div>
  </Modal>;
}
