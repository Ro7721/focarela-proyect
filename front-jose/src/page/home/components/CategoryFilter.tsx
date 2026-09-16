import React from "react";

interface Props {
  categoria: string;
  setCategoria: (categoria: string) => void;
}

export default function CategoryFilter({
  categoria,
  setCategoria,
}: Props) {

  const categorias = [
    {
      id: "todos",
      nombre: "✨ Todos los Productos"
    },
    {
      id: "pizzas",
      nombre: "🍕 Pizzas"
    },
    {
      id: "especiales",
      nombre: "⭐ Especiales"
    },
    {
      id: "calzones",
      nombre: "🥟 Calzones"
    },
    {
      id: "bebidas",
      nombre: "🥤 Bebidas"
    }
  ];

  return (
    <section className="bg-white shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto py-6 px-4">
        <div className="flex justify-center gap-3 flex-wrap">
          {categorias.map((item) => (
            <button
              key={item.id}
              onClick={() => setCategoria(item.id)}
              className={`px-6 py-2.5 rounded-full font-semibold duration-200 text-sm md:text-base ${
                categoria === item.id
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