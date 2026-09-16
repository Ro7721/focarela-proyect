import React, { useState } from "react";
import { Producto } from "../home";

interface Props {
  producto: Producto;
  agregarProducto: (producto: Producto, tamano: string, precioFinal: number) => void;
}

const TAMANOS = [
  { nombre: "Personal", multiplicador: 0.7 },
  { nombre: "Normal", multiplicador: 1 },
  { nombre: "Familiar", multiplicador: 1.4 },
];

export default function ProductCard({
  producto,
  agregarProducto,
}: Props) {

  const tieneTamanos = producto.categoria !== "bebidas";

  const [tamano, setTamano] = useState("Normal");

  const multiplicador = tieneTamanos
    ? TAMANOS.find((t) => t.nombre === tamano)!.multiplicador
    : 1;

  const precioFinal = Math.round(producto.precio * multiplicador);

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

        {tieneTamanos && (

          <div className="flex gap-2 mt-4">

            {TAMANOS.map((t) => (

              <button
                key={t.nombre}
                onClick={() => setTamano(t.nombre)}
                className={`flex-1 text-sm font-semibold py-2 rounded-lg border-2 transition ${
                  tamano === t.nombre
                    ? "bg-red-700 border-red-700 text-white"
                    : "border-gray-200 text-gray-600 hover:border-red-300"
                }`}
              >

                {t.nombre}

              </button>

            ))}

          </div>

        )}

        <div className="flex justify-between items-center mt-6">

          <span className="text-2xl font-bold text-red-700">

            S/. {precioFinal}

          </span>

          <button
            onClick={() => agregarProducto(producto, tamano, precioFinal)}
            className="bg-red-700 hover:bg-red-800 text-white px-6 py-3 rounded-xl font-semibold"
          >

            Agregar

          </button>

        </div>

      </div>

    </div>

  );

}