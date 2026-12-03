import React from "react";
import CartItem from "./CartItem";
import { ItemCarrito } from "../home";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: ItemCarrito[];
  irAPagar: () => void;
  aumentar: (id: string | number) => void;
  reducir: (id: string | number) => void;
}

export default function CartDrawer({
  abierto,
  cerrar,
  carrito,
  irAPagar,
  aumentar,
  reducir,
}: Props) {

  if (!abierto) return null;

  const total = carrito.reduce(
    (suma, item) => suma + item.precio * item.cantidad,
    0
  );

  return (

    <div className="fixed inset-0 bg-black/40 flex justify-end z-50">

      <div className="bg-white w-[420px] h-full shadow-xl flex flex-col">

        {/* Encabezado */}

        <div className="flex justify-between items-center p-6 border-b">

          <h2 className="text-2xl font-bold">
            Mi Pedido
          </h2>

          <button
            onClick={cerrar}
            className="text-3xl"
          >
            ×
          </button>

        </div>

        {/* Productos */}

        <div className="flex-1 overflow-y-auto p-5">

          {carrito.length === 0 ? (

            <div className="text-center mt-20 text-gray-500">

              <div className="text-7xl">
                🛒
              </div>

              <p className="mt-4">
                No hay productos agregados.
              </p>

            </div>

          ) : (

            carrito.map((item) => (

              <CartItem
                key={item.id + item.tamano}
                item={item}
                aumentar={() => aumentar(item.id)}
                reducir={() => reducir(item.id)}
              />

            ))

          )}

        </div>

        {/* Total */}

        <div className="border-t p-6">

          <div className="flex justify-between text-xl font-bold mb-5">

            <span>Total</span>

            <span>S/. {total.toFixed(2)}</span>

          </div>

          <button
            disabled={carrito.length === 0}
            onClick={irAPagar}
            className={`w-full py-4 rounded-xl font-bold text-white

            ${
              carrito.length === 0
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-red-700 hover:bg-red-800"
            }

            `}
          >

            Ir a pagar

          </button>

        </div>

      </div>

    </div>

  );

}
