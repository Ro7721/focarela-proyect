import React from "react";
import { ItemCarrito } from "../home";

interface Props {
  item: ItemCarrito;
}

export default function CartItem({
  item,
}: Props) {

  return (

    <div className="flex items-center gap-4 border rounded-xl p-4 mb-4">

      {/* Imagen */}

      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">

        <img
          src={item.imagen}
          alt={item.nombre}
          className="w-full h-full object-cover"
        />

      </div>

      {/* Información */}

      <div className="flex-1">

        <h3 className="font-bold text-lg">

          {item.nombre}

        </h3>

        <p className="text-gray-500 text-sm">

          {item.tamano}

        </p>

        <p className="text-gray-500">

          Cantidad: {item.cantidad}

        </p>

        <p className="text-red-700 font-bold mt-2">

          S/. {(item.precio * item.cantidad).toFixed(2)}

        </p>

      </div>

    </div>

  );

}