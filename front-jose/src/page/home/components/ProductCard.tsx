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

    <div className="bg-white rounded-3xl shadow-lg overflow-hidden hover:shadow-xl hover:scale-105 duration-300">

      {/* Imagen */}

      <div className="h-52 overflow-hidden">

        <img
          src={producto.imagen}
          alt={producto.nombre}
          className="w-full h-full object-cover hover:scale-110 duration-300"
        />

      </div>

      {/* Información */}

      <div className="p-6">

        <h2 className="text-2xl font-bold text-gray-800">

          {producto.nombre}

        </h2>

        <p className="text-gray-500 mt-2 h-12">

          {producto.descripcion}

        </p>

        <div className="flex justify-between items-center mt-6">

          <span className="text-2xl font-bold text-red-700">

            S/. {precioFinal}

          </span>

          <button
            onClick={() => agregarProducto(producto)}
            className="bg-red-700 hover:bg-red-800 text-white px-6 py-3 rounded-xl font-semibold"
          >

            Agregar

          </button>

        </div>

      </div>

    </div>

  );

}
