import React, { useState } from "react";
import { Producto } from "../home";
import { formatCurrency } from "../../../utils/format";

interface Props {
  producto: Producto;
  agregarProducto: (producto: Producto) => void;
}

const IMAGEN_FALLBACK = "/focarela.jpg";

export default function ProductCard({ producto, agregarProducto }: Props) {
  const [imagen, setImagen] = useState(producto.imagen || IMAGEN_FALLBACK);

  return (
    <article className="bg-white rounded-3xl shadow-lg overflow-hidden hover:shadow-xl duration-300 flex flex-col">
      <div className="h-52 overflow-hidden bg-gray-100">
        <img
          src={imagen || IMAGEN_FALLBACK}
          alt={`Imagen de ${producto.nombre} del menú Focarela`}
          className="w-full h-full object-cover hover:scale-105 duration-300"
          width="600"
          height="400"
          loading="lazy"
          decoding="async"
          onError={() => setImagen(IMAGEN_FALLBACK)}
        />
      </div>

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        <h3 className="text-xl sm:text-2xl font-bold text-gray-800">{producto.nombre}</h3>

        <p className="text-gray-500 mt-2 text-sm sm:text-base flex-1">
          {producto.descripcion}
        </p>

        <div className="flex justify-between items-center gap-3 mt-6">
          <span className="text-xl sm:text-2xl font-bold text-red-700">
            {formatCurrency(producto.precio)}
          </span>

          <button
            type="button"
            onClick={() => agregarProducto(producto)}
            className="bg-red-700 hover:bg-red-800 text-white px-4 sm:px-6 py-3 rounded-xl font-semibold"
            aria-label={`Agregar ${producto.nombre} al pedido`}
          >
            Agregar
          </button>
        </div>
      </div>
    </article>
  );
}
