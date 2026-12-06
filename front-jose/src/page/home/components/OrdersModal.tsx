import React, { useEffect, useMemo, useState } from "react";
import { listarPedidos } from "../../../api/pedido/apipedido";
import { useAuth } from "../../../context/AuthContext";
import { formatCurrency, formatDateTime } from "../../../utils/format";
import { getErrorMessage } from "../../../utils/errors";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
}

export default function OrdersModal({ abierto, cerrar }: Props) {
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const { autenticado } = useAuth();
  const dialogoRef = useDialogA11y<HTMLElement>(abierto, cerrar);

  useEffect(() => {
    if (!abierto) return undefined;

    if (!autenticado) {
      setPedidos([]);
      setError("Inicia sesión con una cuenta autorizada para consultar los pedidos.");
      setCargando(false);
      return undefined;
    }

    let activo = true;
    setCargando(true);
    setError("");

    listarPedidos()
      .then(data => {
        if (!activo) return;
        setPedidos(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        if (!activo) return;
        setPedidos([]);
        setError(getErrorMessage(err, "No se pudieron consultar los pedidos."));
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [abierto, autenticado, recarga]);

  const recientes = useMemo(
    () =>
      [...pedidos]
        .sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime())
        .slice(0, 20),
    [pedidos]
  );

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 flex justify-center items-start sm:items-center z-50 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <section
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="orders-title"
        aria-busy={cargando}
        tabIndex={-1}
        className="bg-white rounded-2xl w-full max-w-3xl p-5 sm:p-8 my-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start gap-4 mb-6">
          <div>
            <h2 id="orders-title" className="text-2xl sm:text-3xl font-bold">
              Pedidos registrados
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Vista del personal: últimos 20 pedidos del sistema.
            </p>
          </div>
          <button
            type="button"
            onClick={cerrar}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar la lista de pedidos"
          >
            ×
          </button>
        </div>

        {!autenticado ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900" role="status">
            <p>Este listado pertenece al panel interno.</p>
            <a href="#/admin/login" className="font-bold underline">
              Inicia sesión con una cuenta autorizada
            </a>
            .
          </div>
        ) : error ? (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRecarga(valor => valor + 1)}
              className="mt-2 underline font-bold"
            >
              Reintentar
            </button>
          </div>
        ) : cargando ? (
          <p className="text-center text-gray-500 py-12" role="status">
            Cargando pedidos…
          </p>
        ) : recientes.length === 0 ? (
          <p className="text-center text-gray-500 py-12">No hay pedidos registrados.</p>
        ) : (
          <div className="space-y-4">
            {recientes.map(pedido => (
              <article className="border rounded-xl p-4 sm:p-5" key={pedido.idPedido}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="font-bold">
                    Pedido #{pedido.numOrden ?? String(pedido.idPedido || "").slice(0, 8)}
                  </h3>
                  <span className="text-orange-700 font-semibold">{pedido.estado || "Pendiente"}</span>
                </div>

                <p className="text-sm text-gray-500 mb-3">
                  {formatDateTime(pedido.fecha)}
                  {pedido.tipoEntrega ? ` · ${pedido.tipoEntrega}` : ""}
                </p>

                {Array.isArray(pedido.detalles) && pedido.detalles.length > 0 && (
                  <ul className="space-y-1 text-gray-700 text-sm">
                    {pedido.detalles.map((item: any, index: number) => (
                      <li key={item.idDetalle || index}>
                        {item.cantidad} × {item.productoNombre || item.nombre || "Producto"}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex justify-end mt-3 font-bold">
                  {formatCurrency(pedido.total)}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
