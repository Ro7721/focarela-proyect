import React from "react";
import { mostrarNumeroPedido } from "../../../utils/numeroPedido";

interface Props { abierto: boolean; cerrar: () => void; pedido?: any; }

export default function OrderSuccess({ abierto, cerrar, pedido }: Props) {
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-10 text-center">
        <div className="text-7xl mb-6">✅</div>
        <h2 className="text-3xl font-bold text-green-700 mb-4">¡Pedido confirmado!</h2>
        <p className="text-gray-600 mb-6">Gracias por comprar en FOCARELA.<br />Guarda tu código para consultar el estado de tu pedido junto con el teléfono que registraste.</p>
        {pedido && <div className="bg-gray-50 rounded-xl p-4 mb-7 text-left">
          <p className="text-xs uppercase text-gray-500">Número de pedido</p>
          <p className="font-bold text-xl">{mostrarNumeroPedido(pedido.numeroPedido)}</p>
          <p className="text-sm text-gray-600">{pedido.detalles?.map((item: any) => `${item.cantidad}x ${item.productoNombre}`).join(', ')}</p>
          <p className="font-bold mt-2">Total: S/ {Number(pedido.total).toFixed(2)}</p>
        </div>}
        <button onClick={cerrar} className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold">Volver al menú</button>
      </div>
    </div>
  );
}
