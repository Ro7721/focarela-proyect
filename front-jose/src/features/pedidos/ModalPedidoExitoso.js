import React from 'react';
import Modal from './ModalPedido';
import { formatoOrden, soles } from './pedidoUtils';

export default function ModalPedidoExitoso({ abierto, pedido, comprobante, cerrar, setModal }) {
  if (!abierto || !pedido) return null;
  return <Modal titulo="Registro exitoso" cerrar={cerrar}>
    <div className="pedido-exito">
      <div className="pedido-exito-icono" aria-hidden="true">✓</div>
      <h2>¡Pedido registrado!</h2>
      <strong className="pedido-exito-numero">{formatoOrden(pedido.numOrden)}</strong>
      <p>El pedido y el pago se registraron correctamente.</p>
      <strong className="pedido-exito-total">{soles(pedido.total)}</strong>
      <p className="pedido-ayuda">{comprobante
        ? 'El pedido está disponible para su preparación.'
        : 'Consulta el comprobante posteriormente desde Caja.'}</p>
    </div>
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" onClick={cerrar}>Aceptar</button>
      {comprobante && <button type="button" className="btn-primary" onClick={() => setModal('comprobante')}>
        Ver comprobante
      </button>}
    </div>
  </Modal>;
}
