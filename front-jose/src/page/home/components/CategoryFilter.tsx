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

    <section className="bg-white shadow-sm">

      <div className="max-w-7xl mx-auto py-8">

        <div className="flex justify-center gap-4 flex-wrap">

          {categorias.map((item) => (

            <button
              key={item.id}
              onClick={() => setCategoria(item.id)}
              className={`px-8 py-3 rounded-full font-semibold duration-200

              ${
                categoria === item.id
                  ? "bg-yellow-400 text-black shadow-lg"
                  : "bg-white border border-gray-300 hover:bg-gray-100"
              }

              `}
            >

              {item.nombre}

            </button>

          ))}

        </div>

      </div>

    </section>

  );

}