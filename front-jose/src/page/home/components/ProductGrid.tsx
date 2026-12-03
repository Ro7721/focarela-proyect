import React from "react";
import ProductCard from "./ProductCard";
import { Producto } from "../home";

interface Props {
  productos: Producto[];
  agregarProducto: (producto: Producto) => void;
}

export default function ProductGrid({
  productos,
  agregarProducto,
}: Props) {

  return (

    <section className="max-w-6xl mx-auto py-10 px-5">

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">

        {productos.map((producto) => (

          <ProductCard
            key={producto.id}
            producto={producto}
            agregarProducto={agregarProducto}
          />

        ))}

      </div>
      {productos.length === 0 && <p className="col-span-full py-12 text-center text-gray-500">No hay productos disponibles para mostrar.</p>}

    </section>

  );

}
