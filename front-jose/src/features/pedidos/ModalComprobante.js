import React from 'react';
import Modal from './ModalPedido';
import { formatoOrden, formatoFecha, soles } from './pedidoUtils';

export default function ModalComprobante({ abierto, comprobante, procesando, error, cerrar, gestionarPdf }) {
  if (!abierto || !comprobante) return null;
  return <Modal titulo="Comprobante de venta" cerrar={cerrar} ocupado={procesando}>
    <div className="pedido-comprobante-header">
      <span>FOCARELA PIZZERÍA</span><h2>{formatoOrden(comprobante.numOrden)}</h2>
      <strong>{comprobante.tipoComprobante || 'Comprobante'}</strong>
      <small>{comprobante.numeroComprobante || 'Número no disponible'}</small>
    </div>
    <div className="pedido-resumen-modal">
      {comprobante.fechaEmision && <div><span>Fecha de emisión</span><strong>{formatoFecha(comprobante.fechaEmision)}</strong></div>}
      {comprobante.nombreCliente && <div><span>Cliente</span><strong>{comprobante.nombreCliente}</strong></div>}
      {comprobante.metodoPago && <div><span>Método de pago</span><strong>{comprobante.metodoPago}</strong></div>}
    </div>
    {comprobante.total != null && <div className="pedido-modal-total">
      <span>Total pagado</span><strong>{soles(comprobante.total)}</strong>
    </div>}
    <p className="pedido-ayuda">El PDF contiene los datos del comprobante generado por el servidor.</p>
    {error && <div className="pedido-aviso error" role="alert">{error}</div>}
    {procesando && <div className="pedido-procesando" role="status">
      <span className="pedido-spinner" />Obteniendo documento PDF...
    </div>}
    <div className="pedido-modal-acciones">
      <button type="button" className="btn-secondary" disabled={procesando} onClick={cerrar}>Cerrar</button>
      <button type="button" className="btn-secondary" disabled={procesando} onClick={() => gestionarPdf(false)}>Ver PDF</button>
      <button type="button" className="btn-primary" disabled={procesando} onClick={() => gestionarPdf(true)}>Descargar PDF</button>
    </div>
  </Modal>;
}
