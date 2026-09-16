import React, { useState } from "react";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: any[];
  confirmar: (datos: any) => void;
}

export default function CheckoutModal({
  abierto,
  cerrar,
  confirmar,
  carrito,
}: Props) {

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("delivery");
  const [metodoPago, setMetodoPago] = useState("efectivo");
  const [referencia, setReferencia] = useState("");
  const [error, setError] = useState("");

  const total = carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !/^\d{9}$/.test(telefono.trim())) {
      setError("Ingresa tu nombre y un teléfono válido de 9 dígitos.");
      return;
    }
    if (tipoEntrega === "delivery" && !direccion.trim()) {
      setError("Ingresa la dirección para el delivery.");
      return;
    }
    confirmar({
      cliente: nombre.trim(), telefono: telefono.trim(),
      direccion: tipoEntrega === "delivery" ? direccion.trim() : "Recojo en tienda",
      tipoEntrega, metodoPago, referencia: referencia.trim(),
    });
    setError("");
  };

  if (!abierto) return null;

  return (

    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

      <form onSubmit={enviar} className="bg-white rounded-2xl w-full max-w-2xl p-8 max-h-[92vh] overflow-y-auto">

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
            required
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
            required type="tel" inputMode="numeric" maxLength={9}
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
            required={tipoEntrega === "delivery"}
            value={direccion}
            onChange={(e)=>setDireccion(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
            rows={3}
          />

        </div>

        <div className="mb-4">
          <label className="font-semibold">Referencia / indicaciones</label>
          <input value={referencia} onChange={(e)=>setReferencia(e.target.value)} className="w-full border rounded-lg p-3 mt-2" placeholder="Ej. casa de puerta azul" />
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
            type="submit"
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800"
          >
            Confirmar · S/ {total.toFixed(2)}

          </button>

        </div>
        {error && <p className="text-red-700 text-sm mt-4 text-right">{error}</p>}
      </form>

    </div>

  );

}
