import React from 'react';
import Modal from './ModalPedido';
import { soles } from './pedidoUtils';

export default function ModalConfirmacionPedido({ abierto, cerrar, ocupado, nombreCliente, cantidadProductos, formulario, total, confirmar }) {
  if (!abierto) return null;
  return <Modal titulo="Confirmar pedido" cerrar={cerrar} ocupado={ocupado}>
    <p className="pedido-modal-descripcion">Revisa los datos antes de registrar el pedido y el pago.</p>
    <div className="pedido-resumen-modal">
      <div><span>Cliente</span><strong>{nombreCliente}</strong></div>
      <div><span>Productos</span><strong>{cantidadProductos}</strong></div>
      <div><span>Tipo de atención</span><strong>{formulario.tipo}</strong></div>
      <div><span>Referencia</span><strong>{formulario.referencia || 'Sin referencia'}</strong></div>
      <div><span>Método de pago</span><strong>{formulario.metodoPago}</strong></div>
      <div><span>Comprobante</span><strong>{formulario.comprobante}</strong></div>
    </div>
    <div className="pedido-modal-total"><span>Total a pagar</span><strong>{soles(total)}</strong></div>
    <p className="pedido-ayuda">Al confirmar, estás indicando que recibiste el pago.</p>
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" onClick={cerrar}>Volver a editar</button>
      <button type="button" className="btn-primary" disabled={ocupado} onClick={confirmar}>
        Confirmar pago y pedido
      </button>
    </div>
  </Modal>;
}
