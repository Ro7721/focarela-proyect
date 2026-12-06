import React from "react";
import { formatCurrency, formatDateTime } from "../../../utils/format";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  pedido?: any;
}

export default function OrderSuccess({ abierto, cerrar, pedido }: Props) {
  const dialogoRef = useDialogA11y(abierto, cerrar);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        tabIndex={-1}
        className="bg-white rounded-2xl w-full max-w-lg p-6 sm:p-10 text-center"
      >
        <div className="text-6xl mb-4" aria-hidden="true">
          ✅
        </div>

        <h2 id="order-success-title" className="text-2xl sm:text-3xl font-bold text-green-700 mb-3">
          ¡Pedido registrado!
        </h2>

        <p className="text-gray-600 mb-6">
          Gracias por comprar en FOCARELA. El equipo ya puede ver tu pedido y comenzar a prepararlo.
        </p>

        {pedido && (
          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
            <p className="font-bold">
              Pedido #{pedido.numOrden ?? String(pedido.idPedido || "").slice(0, 8)}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              {pedido.fecha ? formatDateTime(pedido.fecha) : ""}
            </p>

            {Array.isArray(pedido.detalles) && pedido.detalles.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-gray-700">
                {pedido.detalles.map((item: any, index: number) => (
                  <li key={item.idDetalle || index}>
                    {item.cantidad} × {item.productoNombre || item.nombre || "Producto"}
                  </li>
                ))}
              </ul>
            )}

            <p className="font-bold mt-3">Total: {formatCurrency(pedido.total)}</p>
            {pedido.tipoEntrega && (
              <p className="text-sm text-gray-600">Entrega: {pedido.tipoEntrega}</p>
            )}
          </div>
        )}

        <p className="text-xs text-gray-500 mb-6">
          El pago se coordina al recoger o recibir el pedido.
        </p>

        <button
          type="button"
          onClick={cerrar}
          className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold"
        >
          Volver al menú
        </button>
      </div>
    </div>
  );
}
