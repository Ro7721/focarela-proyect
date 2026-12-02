import React from "react";

interface Props {
  cantidad: number;
  abrirCarrito: () => void;
  abrirPedidos: () => void;
}

export default function Hero({
  cantidad,
  abrirCarrito,
  abrirPedidos,
}: Props) {
  return (
    <>
      {/* HEADER */}

      <header className="bg-white shadow sticky top-0 z-50">

        <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-4">

          <div className="flex items-center">

  <img
    src="/focarela.jpg"
    alt="Focarela Pizzería"
    className="h-20 object-contain"
  />

</div>

          <div className="flex items-center gap-4">

            <a href="/admin/login" className="font-semibold hover:text-red-700">Acceso al personal</a>

            <button
              className="font-semibold hover:text-red-700"
            >
              Ver menú
            </button>

            <button
              onClick={abrirPedidos}
              className="font-semibold hover:text-red-700"
            >
              Mis pedidos
            </button>

            <button
              onClick={abrirCarrito}
              className="bg-red-700 text-white rounded-full px-6 py-3 flex items-center gap-3 hover:bg-red-800"
            >

              Mi pedido

              <span className="bg-white text-red-700 w-7 h-7 rounded-full flex justify-center items-center font-bold">

                {cantidad}

              </span>

            </button>

          </div>

        </div>

      </header>

      {/* HERO */}

      <section className="bg-gradient-to-r from-red-700 to-red-600">

        <div className="max-w-7xl mx-auto py-24 text-center">

          <h2 className="text-white text-5xl font-bold">

            El auténtico sabor italiano en Abancay

          </h2>

          <p className="text-red-100 mt-5 text-xl">

            Pizzas artesanales preparadas al momento.

          </p>

          <div className="mt-12 flex justify-center gap-5">

            <button
              className="bg-white text-red-700 px-8 py-4 rounded-full font-bold hover:scale-105 transition"
            >

              🍕 Pedir Delivery

            </button>

            <button
              className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white hover:text-red-700 transition"
            >

              🏪 Recojo en tienda

            </button>

          </div>

        </div>

      </section>
    </>
  );
}
