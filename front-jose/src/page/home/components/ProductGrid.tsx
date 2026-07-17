import React from "react";
import ProductCard from "./ProductCard";
import { Producto } from "../home";

interface Props {
  productos: Producto[];
  agregarProducto: (producto: Producto, tamano: string, precioFinal: number) => void;
}

export default function ProductGrid({
  productos,
  agregarProducto,
}: Props) {

  return (

    <section className="max-w-7xl mx-auto py-14 px-6">

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

        {productos.map((producto) => (

          <ProductCard
            key={producto.id}
            producto={producto}
            agregarProducto={agregarProducto}
          />

        ))}

      </div>

    </section>

  );

}