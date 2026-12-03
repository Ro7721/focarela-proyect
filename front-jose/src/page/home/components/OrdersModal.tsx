import React, { useState } from "react";
import { consultarPedidoPublico } from "../../../api/pedido/apipedido";
import { mostrarNumeroPedido } from "../../../utils/numeroPedido";

interface Props { abierto: boolean; cerrar: () => void; }

export default function OrdersModal({ abierto, cerrar }: Props) {
  const [numeroPedido, setNumeroPedido] = useState("");
  const [telefono, setTelefono] = useState("");
  const [pedido, setPedido] = useState<any>(null);
  const [error, setError] = useState("");
  const [consultando, setConsultando] = useState(false);

  async function consultar(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setPedido(null);
    if (!numeroPedido.trim() || !/^(PED-)?\d{1,20}$/i.test(numeroPedido.trim()) || !/^\d{9}$/.test(telefono)) {
      setError("Ingresa el número de pedido (por ejemplo, PED-000123) y el teléfono de 9 dígitos usado al comprar.");
      return;
    }
    setConsultando(true);
    try {
      const resultado = await consultarPedidoPublico(numeroPedido.trim(), telefono);
      if (!resultado?.numeroPedido || resultado?.type === "error") throw new Error(resultado?.listMessage?.join(" ") || "No encontramos un pedido con esos datos.");
      setPedido(resultado);
    } catch (e: any) {
      setError(e?.message || "No se pudo consultar el pedido.");
    } finally { setConsultando(false); }
  }

  if (!abierto) return null;
  return <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
    <section className="bg-white rounded-2xl w-full max-w-2xl p-6 md:p-8 max-h-[90vh] overflow-y-auto" aria-labelledby="orders-title">
      <div className="flex justify-between items-start gap-4 mb-6"><div><h2 id="orders-title" className="text-2xl font-bold">Consulta tu pedido</h2><p className="text-gray-500 mt-1">Solo verás el pedido que coincida con tu código y teléfono.</p></div><button type="button" onClick={cerrar} className="text-3xl leading-none" aria-label="Cerrar">×</button></div>
      <form onSubmit={consultar} className="grid gap-4 sm:grid-cols-[1fr_190px_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-medium">Número del pedido<input value={numeroPedido} onChange={e => setNumeroPedido(e.target.value.toUpperCase().replace(/[^0-9PED-]/g, "").slice(0, 24))} maxLength={24} required className="border rounded-lg px-3 py-2 font-normal" placeholder="PED-000123" /></label>
        <label className="grid gap-1 text-sm font-medium">Teléfono<input value={telefono} onChange={e => setTelefono(e.target.value.replace(/\D/g, "").slice(0, 9))} inputMode="numeric" maxLength={9} required className="border rounded-lg px-3 py-2 font-normal" placeholder="9 dígitos" /></label>
        <button className="bg-red-700 hover:bg-red-800 disabled:bg-gray-400 text-white rounded-lg px-4 py-2.5 font-semibold" disabled={consultando}>{consultando ? "Buscando…" : "Consultar"}</button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 text-red-800 p-3 text-sm">{error}</p>}
      {pedido && <article className="mt-6 border rounded-xl p-5">
        <header className="flex flex-wrap justify-between gap-3 items-start"><div><p className="text-xs uppercase tracking-wide text-gray-500">Pedido</p><h3 className="font-bold break-all">{mostrarNumeroPedido(pedido.numeroPedido)}</h3><p className="text-sm text-gray-500">{pedido.fecha ? new Date(pedido.fecha).toLocaleString("es-PE") : ""}</p></div><span className="rounded-full bg-amber-50 text-amber-800 px-3 py-1 text-sm font-semibold">{pedido.estado}</span></header>
        <ul className="divide-y mt-4">{(pedido.detalles || []).map((item: any, index: number) => <li className="py-3 flex justify-between gap-4" key={item.idDetalle || index}><span>{item.cantidad} × {item.productoNombre || "Producto"}<small className="block text-gray-500">S/ {Number(item.precioUnitario || 0).toFixed(2)} c/u</small></span><strong>S/ {Number(item.subtotal || 0).toFixed(2)}</strong></li>)}</ul>
        <div className="border-t pt-3 flex justify-between font-bold"><span>Total</span><span>S/ {Number(pedido.total || 0).toFixed(2)}</span></div>
      </article>}
    </section>
  </div>;
}
