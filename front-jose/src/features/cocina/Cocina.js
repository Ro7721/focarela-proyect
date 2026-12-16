import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNotificar } from '../../context/NotificacionesContext';
import { actualizarPedido, listarPedidos } from '../../services/api/pedido/apipedido';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../config/navigation';
import usePedidosStream from '../../hooks/usePedidosStream';
import { formatCurrency } from '../../utils/format';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';
import Modal from '../../components/ui/Modal';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import './cocina-responsive.css';

const ESTADO_SIGUIENTE = { Pendiente: 'En cocina', 'En cocina': 'Listo' };
const PRIORIDAD_ESTADO = { Pendiente: 0, 'En cocina': 1, Listo: 2 };
const REFRESCO_RESPALDO_MS = 300000;

export default function Cocina() {
  const { usuario } = useAuth();
  const autorizado = normalizeRole(usuario?.rol) === 'COCINA';
  const conexion = usePedidosStream(autorizado);
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState('');
  const [error, setError] = useState('');
  const notificar = useNotificar();
  const bloqueo = useRef(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [pedidoPendiente, setPedidoPendiente] = useState(null);
  const cerrarConfirmacion = useCallback(() => {
    if (!ocupado) { setPedidoPendiente(null); setErrorAccion(''); }
  }, [ocupado]);
  const dialogoRef = useDialogA11y(Boolean(pedidoPendiente), cerrarConfirmacion);

  const cargar = useCallback(async () => {
    try {
      const data = await listarPedidos();
      const lista = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : data;
      if (!Array.isArray(lista)) throw new Error('El servidor devolvió una lista inválida.');
      setPedidos(lista.filter(pedido => Object.prototype.hasOwnProperty.call(PRIORIDAD_ESTADO, pedido.estado))
        .sort((a, b) => PRIORIDAD_ESTADO[a.estado] - PRIORIDAD_ESTADO[b.estado]
          || String(a.fecha || '').localeCompare(String(b.fecha || ''))));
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
    if (!siguiente || bloqueo.current) return false;
    bloqueo.current = true;
    setOcupado(pedido.idPedido);
    setError('');
    setErrorAccion('');
    try {
      const respuesta = await actualizarPedido(pedido.idPedido, { estado: siguiente });
      if (respuesta?.type === 'error' || respuesta?.success === false) {
        throw new Error(respuesta.listMessage?.join(' ') || respuesta.message || 'No se pudo actualizar el estado.');
      }
      setPedidos(anterior => anterior
        .map(item => item.idPedido === pedido.idPedido ? { ...item, estado: siguiente } : item)
        .filter(item => Object.prototype.hasOwnProperty.call(PRIORIDAD_ESTADO, item.estado)));
      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
      notificar(siguiente === 'En cocina'
        ? `Preparación del pedido iniciada correctamente. N.º ${pedido.numOrden ?? '—'}`
        : `Pedido listo para entregar. N.º ${pedido.numOrden ?? '—'}`);
      return true;
    } catch (fallo) {
      const mensajeFallo = fallo.message || 'No se pudo actualizar el estado.';
      await cargar();
      setErrorAccion(mensajeFallo);
      return false;
    } finally {
      bloqueo.current = false;
      setOcupado('');
    }
  };

  const confirmarAvance = async () => {
    if (!pedidoPendiente || ocupado) return;
    if (await avanzar(pedidoPendiente)) setPedidoPendiente(null);
  };

  const confirmarConEnter = evento => {
    if (evento.key !== 'Enter' || ocupado) return;
    evento.preventDefault();
    evento.stopPropagation();
    confirmarAvance();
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
                <StatusBadge className={`rounded-full px-3 py-1 text-sm font-semibold ${pedido.estado === 'Listo' ? 'bg-green-100 text-green-800' : pedido.estado === 'En cocina' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>{pedido.estado}</StatusBadge>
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
                disabled={Boolean(ocupado) || pedido.estado === 'Listo'}
                onClick={() => setPedidoPendiente(pedido)}
                className={`cocina-avance cocina-avance-${pedido.estado === 'Pendiente' ? 'pendiente' : pedido.estado === 'En cocina' ? 'preparacion' : 'listo'}`}
              >
                {ocupado === pedido.idPedido
                  ? 'Actualizando...'
                  : pedido.estado === 'Pendiente'
                    ? 'Iniciar preparación'
                    : pedido.estado === 'En cocina'
                      ? 'Marcar listo'
                      : 'Listo ✓'}
              </Button>
            </article>
          ))}
        </section>
      )}
      {pedidoPendiente && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={evento => {
            if (evento.target === evento.currentTarget && !ocupado) cerrarConfirmacion();
          }}
        >
          <Modal
            ref={dialogoRef}
            as="section"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cocina-confirmacion-titulo"
            aria-busy={Boolean(ocupado)}
            tabIndex={-1}
            onKeyDown={confirmarConEnter}
            className={`cocina-confirmacion cocina-confirmacion-${pedidoPendiente.estado === 'Pendiente' ? 'iniciar' : 'listo'}`}
          >
            <h2 id="cocina-confirmacion-titulo" className="cocina-confirmacion-titulo">
              {pedidoPendiente.estado === 'Pendiente' ? '¿Iniciar preparación?' : '¿Finalizar preparación?'}
            </h2>
            <p className="cocina-confirmacion-numero">N.º {pedidoPendiente.numOrden ?? '—'}</p>
            <p className="cocina-confirmacion-pregunta">
              {pedidoPendiente.estado === 'Pendiente'
                ? 'Confirma para comenzar a preparar este pedido.'
                : 'Confirma que este pedido está listo.'}
            </p>
            <ul className="cocina-confirmacion-productos" aria-label="Productos del pedido">
              {(pedidoPendiente.detalles || []).map((detalle, indice) => (
                <li key={detalle.idDetalle || indice}>
                  <strong>{detalle.cantidad} ×</strong>
                  <span>{detalle.productoNombre || detalle.nombre || 'Producto'}</span>
                </li>
              ))}
            </ul>
            {errorAccion && <ErrorMessage role="alert">{errorAccion}</ErrorMessage>}
            {ocupado && <p className="cocina-confirmacion-progreso" role="status">Actualizando pedido…</p>}
            <div className="cocina-confirmacion-acciones">
              <Button
                type="button"
                onClick={cerrarConfirmacion}
                disabled={Boolean(ocupado)}
                className="cocina-confirmacion-cancelar"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarAvance}
                disabled={Boolean(ocupado)}
                className="cocina-confirmacion-confirmar"
              >
                {ocupado ? 'Actualizando…' : 'Confirmar'}
              </Button>
            </div>
          </Modal>
        </div>
      )}
    </main>
  );
}
