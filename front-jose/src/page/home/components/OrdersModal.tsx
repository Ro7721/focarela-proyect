import React, { useEffect, useState } from "react";
import { listarPedidosWeb } from "../../../services/pedidosWeb";

interface Props { abierto: boolean; cerrar: () => void; }

export default function OrdersModal({ abierto, cerrar }: Props) {
  const [pedidos, setPedidos] = useState<any[]>([]);
  useEffect(() => { if (abierto) setPedidos(listarPedidosWeb()); }, [abierto]);
  if (!abierto) return null;
  return <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
    <div className="bg-white rounded-2xl w-full max-w-3xl p-8 max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <div><h2 className="text-3xl font-bold">Mis pedidos</h2><p className="text-gray-500">Pedidos realizados desde este dispositivo</p></div>
        <button onClick={cerrar} className="text-3xl" aria-label="Cerrar">×</button>
      </div>
      {pedidos.length === 0 ? <p className="text-center text-gray-500 py-12">Todavía no realizaste ningún pedido.</p> : <div className="space-y-5">
        {pedidos.map(pedido => <div className="border rounded-xl p-5" key={pedido.idPedido}>
          <div className="flex justify-between gap-4"><h3 className="font-bold">Pedido {pedido.idPedido}</h3><span className="text-orange-600 font-semibold">{pedido.estado}</span></div>
          <p className="text-sm text-gray-500 mb-3">{new Date(pedido.fecha).toLocaleString('es-PE')}</p>
          {pedido.detalles?.map((item: any, index: number) => <p className="text-gray-600" key={index}>{item.cantidad}x {item.productoNombre} {item.tamano ? `(${item.tamano})` : ''}</p>)}
          <div className="flex justify-between mt-3"><span className="text-sm text-gray-500">{pedido.tipoEntrega === 'delivery' ? 'Delivery' : 'Recojo en tienda'}</span><strong>S/ {Number(pedido.total).toFixed(2)}</strong></div>
        </div>)}
      </div>}
    </div>
  </div>;
}
