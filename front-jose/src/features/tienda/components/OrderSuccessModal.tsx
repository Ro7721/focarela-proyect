import React from "react";
import Button from '../../../components/ui/Button';
import { formatCurrency } from "../../../utils/format";
import { useDialogA11y } from "../../../hooks/useDialogA11y";
import { traducirTipoEntrega } from "../seguimientoPedido";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  pedido?: any;
}

export default function OrderSuccess({ abierto, cerrar, pedido }: Props) {
  const dialogoRef = useDialogA11y(abierto, cerrar);
  const tipoEntrega = traducirTipoEntrega(pedido?.tipoEntrega);

  if (!abierto) return null;

  return (
    <div
      className="order-success-overlay fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4"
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
        className="order-success-dialog bg-white rounded-2xl w-full max-w-lg p-6 sm:p-10 text-center"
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
          <div className="bg-gray-50 rounded-xl p-5 mb-6 text-left">
            <p className="text-center text-3xl sm:text-4xl font-extrabold text-red-700">
              Pedido N° {pedido.numOrden}
            </p>
            <p className="mt-2 text-center text-sm font-semibold text-gray-700">
              Guárdalo: con tu celular podrás seguirlo.
            </p>
            <p className="text-sm text-gray-600 mt-4">
              Estado: <span className="font-semibold text-gray-900">{pedido.estado}</span>
            </p>
            <p className="font-bold mt-2">Total: {formatCurrency(pedido.total)}</p>
            {pedido.tipoEntrega && (
              <p className="text-sm text-gray-600 mt-1">Entrega: {tipoEntrega}</p>
            )}
          </div>
        )}

        <p className="text-xs text-gray-500 mb-6">
          El pago se coordina al recoger o recibir el pedido.
        </p>

        <Button
          type="button"
          onClick={cerrar}
          className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold"
        >
          Volver al menú
        </Button>
      </div>
    </div>
  );
}
