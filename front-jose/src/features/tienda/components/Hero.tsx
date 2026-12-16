import React from "react";
import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';

interface Props {
  cantidad: number;
  abrirCarrito: () => void;
  abrirSeguimiento: () => void;
  irAlMenu: () => void;
}

export default function Hero({
  cantidad,
  abrirCarrito,
  abrirSeguimiento,
  irAlMenu,
}: Props) {
  return (
    <>
      <header className="bg-white shadow sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3 px-4 sm:px-6 py-3">
          <Link to="/" className="flex items-center" aria-label="Ir al inicio de Focarela">
            <img
              src="/focarela.jpg"
              alt="Focarela Pizzería"
              className="h-14 sm:h-16 md:h-20 object-contain"
              width="220"
              height="80"
              decoding="async"
            />
          </Link>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm sm:text-base" aria-label="Navegación de la tienda">
            <Link to="/admin/login" className="font-semibold hover:text-red-700 hidden sm:inline">
              Acceso al personal
            </Link>

            <Button
              type="button"
              onClick={irAlMenu}
              className="store-nav-button font-semibold hover:text-red-700 px-2 py-1"
            >
              Ver menú
            </Button>

            <Button
              type="button"
              onClick={abrirSeguimiento}
              className="store-nav-button font-semibold hover:text-red-700 px-2 py-1"
              aria-label="Consultar seguimiento de pedido"
              title="Consultar seguimiento de pedido"
            >
              Seguimiento
            </Button>

            <button
              type="button"
              onClick={abrirCarrito}
              className="store-nav-cart bg-red-700 text-white rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 hover:bg-red-800"
              aria-label={`Abrir mi pedido, ${cantidad} ${cantidad === 1 ? "producto" : "productos"}`}
              title="Abrir carrito"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.2 6l.7 3h10.8l1.4-5H5.7L5.3 2H2v2h1.7l2.1 10.1A2.5 2.5 0 0 0 8.2 16H19v-2H8.2a.5.5 0 0 1-.5-.4L7.5 11h11.7l2-7H6.1L6 3.5 6.2 6Z" />
              </svg>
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
              className="store-hero-button bg-white text-red-700 px-8 py-4 rounded-full font-bold hover:scale-105 transition"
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
