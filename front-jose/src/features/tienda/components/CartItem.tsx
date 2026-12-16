import React from "react";
import Button from '../../../components/ui/Button';
import { ItemCarrito } from "../home";
import { formatCurrency } from "../../../utils/format";

interface Props {
  item: ItemCarrito;
  cambiarCantidad: (id: string | number, delta: number) => void;
  quitarProducto: (id: string | number) => void;
}

export default function CartItem({ item, cambiarCantidad, quitarProducto }: Props) {
  return (
    <article className="flex items-center gap-3 border rounded-xl p-3">
      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
        <img
          src={item.imagen}
          alt={`Imagen de ${item.nombre} en el pedido`}
          className="w-full h-full object-contain object-center"
          width="80"
          height="80"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-base leading-tight truncate">{item.nombre}</h3>
        <p className="text-gray-500 text-sm">{formatCurrency(item.precio)} c/u</p>

        <div className="flex items-center gap-2 mt-2">
          <Button
            type="button"
            onClick={() => cambiarCantidad(item.id, -1)}
            className="cart-quantity-button w-9 h-9 rounded-lg border border-gray-300 hover:bg-gray-100 text-lg leading-none"
            aria-label={`Quitar una unidad de ${item.nombre}`}
          >
            −
          </Button>
          <span className="min-w-6 text-center font-semibold" aria-live="polite">
            {item.cantidad}
          </span>
          <Button
            type="button"
            onClick={() => cambiarCantidad(item.id, 1)}
            className="cart-quantity-button w-9 h-9 rounded-lg border border-gray-300 hover:bg-gray-100 text-lg leading-none"
            aria-label={`Agregar una unidad de ${item.nombre}`}
          >
            +
          </Button>

          <Button
            type="button"
            onClick={() => quitarProducto(item.id)}
            className="cart-remove-button ml-auto text-xs font-semibold text-red-700 hover:underline"
          >
            Quitar
          </Button>
        </div>
      </div>

      <div className="text-right font-bold text-red-700 whitespace-nowrap">
        {formatCurrency(item.precio * item.cantidad)}
      </div>
    </article>
  );
}
