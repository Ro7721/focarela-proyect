import React, { useCallback, useEffect, useState } from 'react';
import { actualizarPedido, listarPedidos } from '../../services/api/pedido/apipedido';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../config/navigation';
import usePedidosStream from '../../hooks/usePedidosStream';
import { formatCurrency } from '../../utils/format';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';
import './cocina-responsive.css';

const ESTADO_SIGUIENTE = { Pendiente: 'En cocina', 'En cocina': 'Listo' };
const REFRESCO_RESPALDO_MS = 300000;

export default function Cocina() {
  const { usuario } = useAuth();
  const autorizado = normalizeRole(usuario?.rol) === 'COCINA';
  const conexion = usePedidosStream(autorizado);
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState('');
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const data = await listarPedidos();
      const lista = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : data;
      if (!Array.isArray(lista)) throw new Error('El servidor devolvió una lista inválida.');
      setPedidos(lista.filter(pedido => Object.prototype.hasOwnProperty.call(ESTADO_SIGUIENTE, pedido.estado)));
      setError('');
    } catch (fallo) {
      setError(fallo.message || 'No se pudieron cargar los pedidos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!autorizado) return undefined;
    cargar();
    const actualizar = () => { if (!document.hidden) cargar(); };
    window.addEventListener('focarela:pedidos-actualizados', actualizar);
    const respaldo = window.setInterval(actualizar, REFRESCO_RESPALDO_MS);
    return () => {
      window.removeEventListener('focarela:pedidos-actualizados', actualizar);
      window.clearInterval(respaldo);
    };
  }, [autorizado, cargar]);

  const avanzar = async pedido => {
    const siguiente = ESTADO_SIGUIENTE[pedido.estado];
    if (!siguiente || ocupado) return;
    setOcupado(pedido.idPedido);
    setError('');
    try {
      const respuesta = await actualizarPedido(pedido.idPedido, { estado: siguiente });
      if (respuesta?.type === 'error' || respuesta?.success === false) {
        throw new Error(respuesta.listMessage?.join(' ') || respuesta.message || 'No se pudo actualizar el estado.');
      }
      setPedidos(anterior => anterior
        .map(item => item.idPedido === pedido.idPedido ? { ...item, estado: siguiente } : item)
        .filter(item => Object.prototype.hasOwnProperty.call(ESTADO_SIGUIENTE, item.estado)));
      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
    } catch (fallo) {
      setError(fallo.message || 'No se pudo actualizar el estado.');
      cargar();
    } finally {
      setOcupado('');
    }
  };

  if (!autorizado) return <main className="p-8" role="alert">Acceso no disponible.</main>;

  return (
    <main className="cocina-panel min-h-screen bg-gray-100 p-4 sm:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">FOCARELA</p>
          <h1 className="text-3xl font-bold">Panel de cocina</h1>
          <p className="text-gray-600">Pedidos pendientes y en preparación.</p>
        </div>
        <span
          className={`rounded-full px-4 py-2 text-sm font-bold ${conexion === 'en-vivo' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}
          role="status"
          aria-live="polite"
        >
          {conexion === 'en-vivo' ? 'En vivo' : 'Reconectando...'}
        </span>
      </header>

      {error && <ErrorMessage as="p" className="mb-4 rounded-lg bg-red-100 p-3 text-red-800" role="alert">{error}</ErrorMessage>}
      {cargando ? <Loader as="p" role="status">Cargando pedidos...</Loader> : pedidos.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-gray-600">No hay pedidos pendientes de preparación.</p>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Pedidos en preparación">
          {pedidos.map(pedido => (
            <article key={pedido.idPedido} className="rounded-xl bg-white p-5 shadow">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold">Pedido N° {pedido.numOrden ?? '—'}</h2>
                <StatusBadge className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-800">{pedido.estado}</StatusBadge>
              </div>
              <p className="mt-2 text-gray-700">{pedido.clienteNombre || pedido.cliente?.nombre || 'Cliente'}</p>
              <ul className="mt-3 space-y-1 text-sm text-gray-600">
                {(pedido.detalles || []).map((detalle, indice) => (
                  <li key={detalle.idDetalle || indice}>{detalle.cantidad} × {detalle.productoNombre || detalle.nombre || 'Producto'}</li>
                ))}
              </ul>
              <p className="mt-3 font-semibold">Total: {formatCurrency(pedido.total)}</p>
              <Button
                type="button"
                disabled={Boolean(ocupado)}
                onClick={() => avanzar(pedido)}
                className="mt-4 w-full rounded-lg bg-red-700 px-4 py-3 font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {ocupado === pedido.idPedido ? 'Actualizando...' : `Avanzar a ${ESTADO_SIGUIENTE[pedido.estado]}`}
              </Button>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
