import React from "react";
import { ItemCarrito } from "../home";

interface Props {
  item: ItemCarrito;
  aumentar: () => void;
  reducir: () => void;
}

export default function CartItem({ item, aumentar, reducir }: Props) {
  return <article className="flex items-center gap-4 border rounded-xl p-4 mb-4">
    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
      <img src={item.imagen} alt={item.nombre} loading="lazy" className="w-full h-full object-cover" onError={e => { if (!e.currentTarget.src.endsWith("/focarela.jpg")) e.currentTarget.src = "/focarela.jpg"; }} />
    </div>
    <div className="flex-1 min-w-0">
      <h3 className="font-bold text-lg truncate">{item.nombre}</h3>
      <p className="text-gray-500 text-sm">{item.tamano}</p>
      <div className="inline-flex items-center gap-2 mt-1" aria-label={`Cantidad ${item.cantidad}`}>
        <button type="button" onClick={reducir} className="w-7 h-7 rounded-full border text-lg leading-none" aria-label={`Reducir ${item.nombre}`}>−</button>
        <strong className="min-w-5 text-center">{item.cantidad}</strong>
        <button type="button" onClick={aumentar} className="w-7 h-7 rounded-full border text-lg leading-none" aria-label={`Aumentar ${item.nombre}`}>+</button>
      </div>
      <p className="text-red-700 font-bold mt-2">S/. {(item.precio * item.cantidad).toFixed(2)}</p>
    </div>
  </article>;
}
