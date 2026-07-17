import React from "react";

interface Props {
  abierto: boolean;
  cerrar: () => void;
}

export default function OrderSuccess({
  abierto,
  cerrar,
}: Props) {

  if (!abierto) return null;

  return (

    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">

      <div className="bg-white rounded-2xl w-[500px] p-10 text-center">

        <div className="text-7xl mb-6">
          ✅
        </div>

        <h2 className="text-3xl font-bold text-green-700 mb-4">

          ¡Pedido Confirmado!

        </h2>

        <p className="text-gray-600 mb-8">

          Gracias por comprar en FOCARELA.

          <br />

          Estamos preparando tu pedido.

        </p>

        <button

          onClick={cerrar}

          className="bg-red-700 hover:bg-red-800 text-white px-8 py-3 rounded-xl font-semibold"

        >

          Volver al menú

        </button>

      </div>

    </div>

  );

}