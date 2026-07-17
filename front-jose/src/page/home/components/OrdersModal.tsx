import React from "react";

interface Props {
  abierto: boolean;
  cerrar: () => void;
}

export default function OrdersModal({
  abierto,
  cerrar,
}: Props) {

  if (!abierto) return null;

  return (

    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">

      <div className="bg-white rounded-2xl w-[700px] p-8">

        <div className="flex justify-between items-center mb-8">

          <h2 className="text-3xl font-bold">

            Mis Pedidos

          </h2>

          <button

            onClick={cerrar}

            className="text-3xl"

          >

            ×

          </button>

        </div>

        <div className="space-y-5">

          <div className="border rounded-xl p-5">

            <div className="flex justify-between">

              <h3 className="font-bold">

                Pedido #0001

              </h3>

              <span className="text-yellow-600 font-semibold">

                Preparando

              </span>

            </div>

            <p className="text-gray-600 mt-2">

              Americana x2

            </p>

            <p className="text-gray-600">

              Coca Cola x1

            </p>

            <p className="mt-3 font-bold">

              Total: S/.74.00

            </p>

          </div>

          <div className="border rounded-xl p-5">

            <div className="flex justify-between">

              <h3 className="font-bold">

                Pedido #0002

              </h3>

              <span className="text-green-700 font-semibold">

                Entregado

              </span>

            </div>

            <p className="text-gray-600 mt-2">

              Pepperoni x1

            </p>

            <p className="mt-3 font-bold">

              Total: S/.38.00

            </p>

          </div>

        </div>

      </div>

    </div>

  );

}