import React from 'react';
import { soles, iconoProducto } from './pedidoUtils';

export default function ProductoCatalogoCard({ producto, seleccionado, deshabilitado, agregar }) {
  return <button type="button" className={`producto-card ${seleccionado ? 'seleccionado' : ''}`}
    disabled={deshabilitado} onClick={() => agregar(producto)}
    aria-label={`Agregar ${producto.nombre}, ${soles(producto.precio)}`}>
    <span className="producto-icono" aria-hidden="true">{iconoProducto(producto)}</span>
    <span className="producto-nombre">{producto.nombre}</span>
    <strong className="producto-precio">{soles(producto.precio)}</strong>
    <span className="producto-agregar">{seleccionado
      ? `${seleccionado.cantidad} agregado(s) · +` : '+ Agregar'}</span>
  </button>;
}
