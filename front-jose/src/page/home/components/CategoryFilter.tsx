import React from "react";

interface Props {
  categoria: string;
  setCategoria: (categoria: string) => void;
  categorias: Array<{ idCategoria: string; nombre: string }>;
}

export default function CategoryFilter({
  categoria,
  setCategoria,
  categorias: categoriasBackend,
}: Props) {
  const categorias = [{ idCategoria: "todos", nombre: "Todos los productos" }, ...categoriasBackend];

  return (
    <section className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto py-5 px-4">
        <div
          className="flex md:justify-center gap-3 overflow-x-auto pb-1"
          role="group"
          aria-label="Filtrar el menú por categoría"
        >
          {categorias.map(item => {
            const activo = categoria === item.idCategoria;
            return (
              <button
                key={item.idCategoria}
                type="button"
                onClick={() => setCategoria(item.idCategoria)}
                aria-pressed={activo}
                className={`px-5 py-2.5 rounded-full font-semibold duration-200 text-sm md:text-base whitespace-nowrap ${
                  activo
                    ? "bg-yellow-400 text-black shadow-md"
                    : "bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {item.nombre}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
