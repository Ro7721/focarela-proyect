import React from 'react';
import Modal from './ModalPedido';
import { formatoOrden } from './pedidoUtils';

export default function ModalConfirmacionEntrega({ pedido, ocupado, error, cerrar, confirmar }) {
  if (!pedido) return null;
  return <Modal titulo="Confirmar entrega" cerrar={cerrar} ocupado={ocupado}>
    <p className="pedido-modal-descripcion">
      ¿Confirmas que el pedido {formatoOrden(pedido.numOrden)} ya fue entregado al cliente?
    </p>
    {error && <div className="pedido-aviso error" role="alert">{error}</div>}
    {ocupado && <p className="pedido-procesando" role="status"><span className="pedido-spinner" />Confirmando entrega…</p>}
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" disabled={ocupado} onClick={cerrar}>Volver</button>
      <button type="button" className="btn-primary" disabled={ocupado} onClick={confirmar}>
        {ocupado ? 'Confirmando…' : 'Confirmar entrega'}
      </button>
    </div>
  </Modal>;
}
