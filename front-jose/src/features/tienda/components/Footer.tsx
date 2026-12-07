import React from "react";
import { Link } from 'react-router-dom';

export default function Footer() {
  const anio = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div>
          <h2 className="text-2xl font-bold">🍕 FOCARELA</h2>
          <p className="mt-3 text-gray-300 text-sm">
            El auténtico sabor italiano en Abancay.
          </p>
        </div>

        <div className="text-sm text-gray-300">
          <h3 className="font-bold text-white mb-3">Horario</h3>
          <p>Lunes a domingo</p>
          <p>12:00 p. m. – 11:00 p. m.</p>
        </div>

        <div className="text-sm text-gray-300">
          <h3 className="font-bold text-white mb-3">Pedidos y acceso</h3>
          <p>Delivery y recojo en tienda.</p>
          <Link to="/admin/login" className="inline-block mt-2 underline hover:text-white">
            Acceso al personal
          </Link>
        </div>
      </div>

      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {anio} Focarela. Todos los derechos reservados.
      </div>
    </footer>
  );
}
