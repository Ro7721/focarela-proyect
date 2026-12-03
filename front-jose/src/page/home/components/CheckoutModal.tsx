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
  const [referencia, setReferencia] = useState("");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const total = carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carrito.length) { setError("Agrega al menos un producto antes de confirmar el pedido."); return; }
    if (nombre.trim().length < 2 || nombre.trim().length > 255 || !/^\d{9}$/.test(telefono.trim())) {
      setError("Ingresa tu nombre y un teléfono válido de 9 dígitos.");
      return;
    }
    if (direccion.trim().length < 5 || direccion.trim().length > 255) {
      setError("Ingresa la dirección del cliente.");
      return;
    }
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) { setError("Ingresa un correo válido."); return; }
    setEnviando(true);
    try {
      await confirmar({
        cliente: nombre.trim(), telefono: telefono.trim(), correo: correo.trim(), direccion: direccion.trim(), referencia: referencia.trim(),
      });
      setError("");
    } catch (e: any) {
      setError(e?.message || "No se pudo registrar el pedido. Inténtalo nuevamente.");
    } finally { setEnviando(false); }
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
            type="button"
            onClick={cerrar}
            className="text-3xl"
          >
            ×
          </button>

        </div>

        <section className="mb-5 rounded-xl bg-gray-50 p-4" aria-label="Resumen del pedido">
          <h3 className="font-bold mb-2">Resumen · {carrito.reduce((suma, item) => suma + item.cantidad, 0)} productos</h3>
          <ul className="space-y-1 max-h-32 overflow-y-auto">{carrito.map(item => <li className="flex justify-between gap-3 text-sm" key={`${item.id}-${item.tamano}`}><span>{item.cantidad} × {item.nombre}</span><span className="font-semibold">S/ {(item.precio * item.cantidad).toFixed(2)}</span></li>)}</ul>
        </section>

        {/* Nombre */}

        <div className="mb-4">

          <label className="font-semibold">

            Nombre Completo

          </label>

          <input
            required
            type="text"
            minLength={2}
            maxLength={255}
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

        <div className="mb-4">
          <label className="font-semibold">Dirección de entrega</label>
          <textarea
            required
            minLength={5}
            maxLength={255}
            value={direccion}
            onChange={(e)=>setDireccion(e.target.value)}
            className="w-full border rounded-lg p-3 mt-2"
            rows={3}
          />

        </div>

        <div className="mb-4">
          <label className="font-semibold">Referencia (opcional)</label>
          <input type="text" maxLength={255} value={referencia} onChange={e => setReferencia(e.target.value)} placeholder="Piso, color de puerta o punto cercano" className="w-full border rounded-lg p-3 mt-2" />
        </div>

        <div className="mb-4">
          <label className="font-semibold">Correo electrónico (opcional)</label>
          <input type="email" autoComplete="email" maxLength={150} value={correo} onChange={e => setCorreo(e.target.value)} className="w-full border rounded-lg p-3 mt-2" />
        </div>

        <div className="flex justify-end gap-4">

          <button
            type="button"
            onClick={cerrar}
            className="px-6 py-3 rounded-lg border"
          >

            Cancelar

          </button>

          <button
            type="submit"
            disabled={enviando}
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800"
          >
            {enviando ? "Enviando…" : `Confirmar · S/ ${total.toFixed(2)}`}

          </button>

        </div>
        {error && <p className="text-red-700 text-sm mt-4 text-right">{error}</p>}
      </form>

    </div>

  );

}
