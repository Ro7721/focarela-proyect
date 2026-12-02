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
    <section className="bg-white shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto py-6 px-4">
        <div className="flex justify-center gap-3 flex-wrap">
          {categorias.map((item) => (
            <button
              key={item.idCategoria}
              onClick={() => setCategoria(item.idCategoria)}
              className={`px-6 py-2.5 rounded-full font-semibold duration-200 text-sm md:text-base ${
                categoria === item.idCategoria
                  ? "bg-yellow-400 text-black shadow-md transform scale-105"
                  : "bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100"
              }`}
            >
              {item.nombre}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
