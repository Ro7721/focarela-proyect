import React, { useEffect, useState } from "react";
import { listarPedidos } from "../../../api/pedido/apipedido";
import { useAuth } from "../../../context/AuthContext";

interface Props { abierto: boolean; cerrar: () => void; }
export default function OrdersModal({ abierto, cerrar }: Props) {
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [error, setError] = useState("");
  const { autenticado } = useAuth();
  useEffect(() => {
    if (!abierto) return;
    if (!autenticado) { setPedidos([]); setError("Inicia sesión con una cuenta autorizada para consultar pedidos."); return; }
    listarPedidos().then(data => { setPedidos(Array.isArray(data) ? data : []); setError(""); }).catch(e => { setPedidos([]); setError(e.message); });
  }, [abierto, autenticado]);
  if (!abierto) return null;
  return <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4"><section className="bg-white rounded-2xl w-full max-w-3xl p-8 max-h-[90vh] overflow-y-auto" aria-labelledby="orders-title"><div className="flex justify-between items-center mb-8"><div><h2 id="orders-title" className="text-3xl font-bold">Pedidos registrados</h2><p className="text-gray-500">Información consultada desde el backend</p></div><button onClick={cerrar} className="text-3xl" aria-label="Cerrar">×</button></div>{error ? <p role="alert">{error}</p> : pedidos.length === 0 ? <p className="text-center text-gray-500 py-12">No hay pedidos registrados.</p> : <div className="space-y-5">{pedidos.map(p => <article className="border rounded-xl p-5" key={p.idPedido}><div className="flex justify-between gap-4"><h3 className="font-bold">Pedido {p.idPedido}</h3><span className="text-orange-600 font-semibold">{p.estado}</span></div><p className="text-sm text-gray-500 mb-3">{p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '—'}</p>{p.detalles?.map((item: any, index: number) => <p className="text-gray-600" key={item.idDetalle || index}>{item.cantidad}x {item.productoNombre || item.nombre || 'Producto'}</p>)}<div className="flex justify-end mt-3"><strong>S/ {Number(p.total || 0).toFixed(2)}</strong></div></article>)}</div>}</section></div>;
}
