import React from 'react';
import Modal from './ModalPedido';
import { soles } from './pedidoUtils';

export default function ModalVistaPreviaPedido({ abierto, cerrar, nombreCliente, formulario, carrito, total }) {
  if (!abierto) return null;
  return <Modal titulo="Vista previa del pedido" cerrar={cerrar}>
    <p className="pedido-modal-descripcion">Documento informativo. Todavía no es un comprobante emitido.</p>
    <div className="pedido-resumen-modal">
      <div><span>Cliente</span><strong>{nombreCliente}</strong></div>
      <div><span>Tipo de atención</span><strong>{formulario.tipo}</strong></div>
      <div><span>Referencia</span><strong>{formulario.referencia || 'Sin referencia'}</strong></div>
    </div>
    <div className="pedido-preview-scroll"><table className="receipt-table">
      <thead><tr><th scope="col">CANT.</th><th scope="col">PRODUCTO</th><th scope="col">IMPORTE</th></tr></thead>
      <tbody>{carrito.map(producto => <tr key={producto.idProducto}>
        <td>{producto.cantidad}</td><td>{producto.nombre}</td>
        <td>{soles(producto.precio * producto.cantidad)}</td>
      </tr>)}</tbody>
    </table></div>
    <div className="pedido-modal-total"><span>Total estimado</span><strong>{soles(total)}</strong></div>
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" onClick={cerrar}>Continuar editando</button>
    </div>
  </Modal>;
}
