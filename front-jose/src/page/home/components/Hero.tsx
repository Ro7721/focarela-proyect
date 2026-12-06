import React from "react";

interface Props {
  cantidad: number;
  abrirCarrito: () => void;
  abrirPedidos: () => void;
  irAlMenu: () => void;
}

export default function Hero({
  cantidad,
  abrirCarrito,
  abrirPedidos,
  irAlMenu,
}: Props) {
  return (
    <>
      <header className="bg-white shadow sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3 px-4 sm:px-6 py-3">
          <a href="#/" className="flex items-center" aria-label="Ir al inicio de Focarela">
            <img
              src="/focarela.jpg"
              alt="Focarela Pizzería"
              className="h-14 sm:h-16 md:h-20 object-contain"
              width="220"
              height="80"
              decoding="async"
            />
          </a>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm sm:text-base" aria-label="Navegación de la tienda">
            <a href="#/admin/login" className="font-semibold hover:text-red-700 hidden sm:inline">
              Acceso al personal
            </a>

            <button
              type="button"
              onClick={irAlMenu}
              className="font-semibold hover:text-red-700 px-2 py-1"
            >
              Ver menú
            </button>

            <button
              type="button"
              onClick={abrirPedidos}
              className="font-semibold hover:text-red-700 px-2 py-1"
            >
              Pedidos
            </button>

            <button
              type="button"
              onClick={abrirCarrito}
              className="bg-red-700 text-white rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 hover:bg-red-800"
              aria-label={`Abrir mi pedido, ${cantidad} productos`}
            >
              Mi pedido
              <span className="bg-white text-red-700 min-w-7 h-7 px-1 rounded-full flex justify-center items-center font-bold">
                {cantidad}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-r from-red-700 to-red-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h1 className="text-white text-3xl sm:text-5xl font-bold leading-tight">
            El auténtico sabor italiano en Abancay
          </h1>

          <p className="text-red-100 mt-5 text-lg sm:text-xl">
            Pizzas artesanales preparadas al momento.
          </p>

          <div className="mt-10 sm:mt-12 flex flex-col sm:flex-row justify-center gap-4">
            <button
              type="button"
              onClick={irAlMenu}
              className="bg-white text-red-700 px-8 py-4 rounded-full font-bold hover:scale-105 transition"
            >
              Ver menú
            </button>
          </div>

          <p className="text-red-100 text-sm mt-5">
            Elige tus productos y al final indica si lo quieres con delivery o para recoger.
          </p>
        </div>
      </section>
    </>
  );
}
