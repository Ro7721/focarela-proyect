import React from "react";
import { Producto } from "../home";

interface Props {
  producto: Producto;
  agregarProducto: (producto: Producto) => void;
}

export default function ProductCard({
  producto,
  agregarProducto,
}: Props) {

  const precioFinal = producto.precio;

  return (

    <div className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg hover:-translate-y-0.5 duration-200">

      {/* Imagen */}

      <div className="h-40 overflow-hidden">

        <img
          src={producto.imagen}
          alt={producto.nombre}
          loading="lazy"
          decoding="async"
          onError={(event) => { if (!event.currentTarget.src.endsWith("/focarela.jpg")) event.currentTarget.src = "/focarela.jpg"; }}
          className="w-full h-full object-cover hover:scale-110 duration-300"
        />

      </div>

      {/* Información */}

      <div className="p-4">

        <h2 className="text-xl font-bold text-gray-800">

          {producto.nombre}

        </h2>

        <p className="text-sm text-gray-500 mt-1 h-10 line-clamp-2">

          {producto.descripcion}

        </p>

        <div className="flex justify-between items-center mt-4">

          <span className="text-xl font-bold text-red-700">

            S/. {precioFinal}

          </span>

          <button
            onClick={() => agregarProducto(producto)}
            className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg font-semibold text-sm"
          >

            Agregar

          </button>

        </div>

      </div>

    </div>

  );

}
