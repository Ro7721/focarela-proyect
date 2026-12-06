import React from "react";
import CartItem from "./CartItem";
import { ItemCarrito } from "../home";
import { formatCurrency } from "../../../utils/format";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: ItemCarrito[];
  total: number;
  autenticado: boolean;
  cambiarCantidad: (id: string | number, delta: number) => void;
  quitarProducto: (id: string | number) => void;
  vaciarCarrito: () => void;
  irAPagar: () => void;
}

export default function CartDrawer({
  abierto,
  cerrar,
  carrito,
  total,
  autenticado,
  cambiarCantidad,
  quitarProducto,
  vaciarCarrito,
  irAPagar,
}: Props) {
  const dialogoRef = useDialogA11y(abierto, cerrar);

  if (!abierto) return null;

  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-end z-50"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex={-1}
        className="bg-white w-full sm:max-w-[440px] h-full shadow-xl flex flex-col"
      >
        <div className="flex justify-between items-center gap-4 p-5 sm:p-6 border-b">
          <div>
            <h2 id="cart-title" className="text-2xl font-bold">
              Mi pedido
            </h2>
            <p className="text-sm text-gray-500">
              {unidades} {unidades === 1 ? "producto" : "productos"}
            </p>
          </div>

          <button
            type="button"
            onClick={cerrar}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar el carrito"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {carrito.length === 0 ? (
            <div className="text-center mt-16 text-gray-500">
              <div className="text-6xl" aria-hidden="true">
                🛒
              </div>
              <p className="mt-4 font-semibold">Tu carrito está vacío</p>
              <p className="mt-1 text-sm">Agrega productos del menú para comenzar.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {carrito.map(item => (
                  <CartItem
                    key={`${item.id}-${item.tamano}`}
                    item={item}
                    cambiarCantidad={cambiarCantidad}
                    quitarProducto={quitarProducto}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={vaciarCarrito}
                className="mt-4 text-sm font-semibold text-red-700 hover:underline"
              >
                Vaciar carrito
              </button>
            </>
          )}
        </div>

        <div className="border-t p-5 sm:p-6">
          {!autenticado && carrito.length > 0 && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">
              Para registrar el pedido necesitas una cuenta autorizada.{" "}
              <a href="#/admin/login" className="font-bold underline">
                Inicia sesión
              </a>
              ; el carrito se conserva en esta pestaña.
            </div>
          )}

          <div className="flex justify-between text-xl font-bold mb-5">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button
            type="button"
            disabled={carrito.length === 0}
            onClick={irAPagar}
            className={`w-full py-4 rounded-xl font-bold text-white ${
              carrito.length === 0
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-red-700 hover:bg-red-800"
            }`}
          >
            Continuar con el pedido
          </button>

          <p className="mt-3 text-center text-xs text-gray-500">
            El pago se coordina al recoger o recibir el pedido.
          </p>
        </div>
      </div>
    </div>
  );
}
