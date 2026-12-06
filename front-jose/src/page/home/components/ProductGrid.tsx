import React from "react";
import ProductCard from "./ProductCard";
import { Producto } from "../home";

interface Props {
  productos: Producto[];
  agregarProducto: (producto: Producto) => void;
  cargando?: boolean;
  error?: string;
  onReintentar?: () => void;
  categoriaActiva?: string;
  categorias?: Array<{ idCategoria: string; nombre: string }>;
}

export default function ProductGrid({
  productos,
  agregarProducto,
  cargando = false,
  error = "",
  onReintentar,
  categoriaActiva = "todos",
  categorias = [],
}: Props) {
  const categoria = categorias.find(item => item.idCategoria === categoriaActiva);

  return (
    <section id="menu" className="max-w-7xl mx-auto py-10 sm:py-14 px-4 sm:px-6 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Nuestro menú</h2>
          <p className="text-gray-500 mt-1">
            {categoriaActiva === "todos"
              ? "Todos los productos disponibles"
              : categoria?.nombre || "Productos filtrados"}
          </p>
        </div>
        <span className="text-sm text-gray-500">
          {productos.length} {productos.length === 1 ? "producto" : "productos"}
        </span>
      </div>

      {error && (
        <div className="catalog-error" role="alert">
          <p>{error}</p>
          {onReintentar && (
            <button
              type="button"
              onClick={onReintentar}
              className="mt-2 underline font-bold"
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {cargando ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-live="polite">
          {[1, 2, 3].map(item => (
            <div key={item} className="bg-white rounded-3xl border overflow-hidden animate-pulse">
              <div className="h-52 bg-gray-200" />
              <div className="p-6 space-y-3">
                <div className="h-5 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-100 rounded" />
                <div className="h-3 bg-gray-100 rounded w-4/5" />
              </div>
            </div>
          ))}
          <span className="sr-only">Cargando el catálogo…</span>
        </div>
      ) : productos.length === 0 && !error ? (
        <p className="py-12 text-center text-gray-500">
          No hay productos disponibles para esta categoría.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productos.map(producto => (
            <ProductCard
              key={producto.id}
              producto={producto}
              agregarProducto={agregarProducto}
            />
          ))}
        </div>
      )}
    </section>
  );
}
