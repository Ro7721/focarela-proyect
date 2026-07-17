import React, { useState } from "react";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  confirmar: () => void;
}

export default function CheckoutModal({
  abierto,
  cerrar,
  confirmar,
}: Props) {

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("delivery");
  const [metodoPago, setMetodoPago] = useState("efectivo");

  if (!abierto) return null;

  return (

    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

      <div className="bg-white rounded-2xl w-full max-w-2xl p-8">

        <div className="flex justify-between items-center mb-6">

          <h2 className="text-3xl font-bold text-red-700">

            Finalizar Pedido

          </h2>

          <button
            onClick={cerrar}
            className="text-3xl"
          >
            ×
          </button>

        </div>

        {/* Nombre */}

        <div className="mb-4">

          <label className="font-semibold">

            Nombre Completo

          </label>

          <input
            type="text"
            value={nombre}
            onChange={(e)=>setNombre(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
          />

        </div>

        {/* Teléfono */}

        <div className="mb-4">

          <label className="font-semibold">

            Teléfono

          </label>

          <input
            type="text"
            value={telefono}
            onChange={(e)=>setTelefono(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
          />

        </div>

        {/* Dirección */}

        <div className="mb-4">

          <label className="font-semibold">

            Dirección

          </label>

          <textarea
            value={direccion}
            onChange={(e)=>setDireccion(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
            rows={3}
          />

        </div>

        {/* Tipo de entrega */}

        <div className="mb-4">

          <label className="font-semibold">

            Tipo de entrega

          </label>

          <select
            value={tipoEntrega}
            onChange={(e)=>setTipoEntrega(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
          >

            <option value="delivery">
              Delivery
            </option>

            <option value="tienda">
              Recojo en tienda
            </option>

          </select>

        </div>

        {/* Método de pago */}

        <div className="mb-6">

          <label className="font-semibold">

            Método de pago

          </label>

          <select
            value={metodoPago}
            onChange={(e)=>setMetodoPago(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
          >

            <option value="efectivo">
              Efectivo
            </option>

            <option value="yape">
              Yape
            </option>

            <option value="plin">
              Plin
            </option>

            <option value="tarjeta">
              Tarjeta
            </option>

          </select>

        </div>

        <div className="flex justify-end gap-4">

          <button
            onClick={cerrar}
            className="px-6 py-3 rounded-lg border"
          >

            Cancelar

          </button>

          <button
            onClick={confirmar}
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800"
          >

            Confirmar Pedido

          </button>

        </div>

      </div>

    </div>

  );

}