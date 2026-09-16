import React from "react";

interface Props { abierto: boolean; cerrar: () => void; pedido?: any; }

export default function OrderSuccess({ abierto, cerrar, pedido }: Props) {
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-10 text-center">
        <div className="text-7xl mb-6">✅</div>
        <h2 className="text-3xl font-bold text-green-700 mb-4">¡Pedido confirmado!</h2>
        <p className="text-gray-600 mb-6">Gracias por comprar en FOCARELA.<br />Estamos preparando tu pedido.</p>
        {pedido && <div className="bg-gray-50 rounded-xl p-4 mb-7 text-left">
          <p className="font-bold">{pedido.idPedido}</p>
          <p className="text-sm text-gray-600">{pedido.detalles?.map((item: any) => `${item.cantidad}x ${item.productoNombre}`).join(', ')}</p>
          <p className="font-bold mt-2">Total: S/ {Number(pedido.total).toFixed(2)}</p>
        </div>}
        <button onClick={cerrar} className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold">Volver al menú</button>
      </div>
    </div>
  );
}
