import React, { useCallback, useEffect, useRef, useState } from "react";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { useDialogA11y } from "../../../hooks/useDialogA11y";
import { getErrorMessage } from "../../../utils/errors";
import { consultarPedidoPublico } from "../../../services/api/pedido/apipedido";
import {
  formatearFechaPedido,
  guardarSeguimientoReciente,
  leerSeguimientoReciente,
  traducirTipoEntrega,
} from "../seguimientoPedido";

const ESTADOS = ["Pendiente", "En cocina", "Listo", "Entregado"];
const INTERVALO_MS = 60_000;
const ESPERA_429_PREDETERMINADA_MS = 60_000;

interface PedidoSeguimiento {
  numOrden: number;
  estado: string;
  tipoEntrega: string;
  fecha: string;
}

interface ConsultaActiva {
  numOrden: number;
  telefono: string;
}

interface Props {
  abierto: boolean;
  cerrar: () => void;
}

function esperaDelServidor(error: any): number {
  const headers = error?.response?.headers;
  const valor = headers?.get?.("Retry-After") || headers?.["retry-after"];
  if (!valor) return ESPERA_429_PREDETERMINADA_MS;
  const segundos = Number(valor);
  if (Number.isFinite(segundos) && segundos >= 0) return segundos * 1000;
  const fecha = Date.parse(String(valor));
  return Number.isFinite(fecha) ? Math.max(0, fecha - Date.now()) : ESPERA_429_PREDETERMINADA_MS;
}

function horaLima(fecha: Date): string {
  return new Intl.DateTimeFormat("es-PE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Lima",
  }).format(fecha);
}

export default function OrderTrackingModal({ abierto, cerrar }: Props) {
  const [numOrden, setNumOrden] = useState("");
  const [telefono, setTelefono] = useState("");
  const [consultaActiva, setConsultaActiva] = useState<ConsultaActiva | null>(null);
  const [pedido, setPedido] = useState<PedidoSeguimiento | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [pausaHasta, setPausaHasta] = useState(0);
  const [ahora, setAhora] = useState(Date.now());
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);
  const solicitudActiva = useRef(false);
  const abortarRef = useRef<AbortController | null>(null);

  const dialogoRef = useDialogA11y(abierto, () => {
    if (!cargando) cerrar();
  });

  const consultar = useCallback(async (orden: string | number, celular: string) => {
    const ordenNumero = Number(orden);
    const celularNormalizado = celular.trim();
    if (!Number.isInteger(ordenNumero) || ordenNumero < 1) {
      setError("Ingresa un número de pedido válido.");
      return;
    }
    if (!/^9\d{8}$/.test(celularNormalizado)) {
      setError("Ingresa un celular válido de 9 dígitos que empiece con 9.");
      return;
    }
    if (solicitudActiva.current) return;

    solicitudActiva.current = true;
    const controller = new AbortController();
    abortarRef.current = controller;
    setCargando(true);
    setError("");
    try {
      const resultado = await consultarPedidoPublico(ordenNumero, celularNormalizado, { signal: controller.signal });
      if (!resultado?.numOrden || !resultado?.estado) {
        throw new Error("El servidor devolvió una respuesta de seguimiento incompleta.");
      }
      const datosMinimos: PedidoSeguimiento = {
        numOrden: resultado.numOrden,
        estado: resultado.estado,
        tipoEntrega: resultado.tipoEntrega,
        fecha: resultado.fecha,
      };
      setPedido(datosMinimos);
      setConsultaActiva({ numOrden: ordenNumero, telefono: celularNormalizado });
      setUltimaActualizacion(new Date());
      setPausaHasta(0);
      guardarSeguimientoReciente({ numOrden: ordenNumero, telefono: celularNormalizado });
    } catch (fallo: any) {
      if (fallo?.name === "AbortError") return;
      const status = fallo?.response?.status;
      if (status === 429) {
        setPausaHasta(Date.now() + esperaDelServidor(fallo));
        setError("Alcanzaste el límite temporal de consultas. Espera antes de volver a actualizar.");
      } else if (status === 404) {
        setPedido(null);
        setConsultaActiva(null);
        setUltimaActualizacion(null);
        setError("No encontramos un pedido con esos datos.");
      } else {
        setError(getErrorMessage(fallo, "No se pudo consultar el pedido. Revisa tu conexión e inténtalo nuevamente."));
      }
    } finally {
      solicitudActiva.current = false;
      abortarRef.current = null;
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!abierto) return undefined;
    const reciente = leerSeguimientoReciente();
    setPedido(null);
    setConsultaActiva(null);
    setUltimaActualizacion(null);
    setError("");
    if (reciente) {
      setNumOrden(String(reciente.numOrden));
      setTelefono(reciente.telefono);
      setConsultaActiva(reciente);
      void consultar(reciente.numOrden, reciente.telefono);
    } else {
      setNumOrden("");
      setTelefono("");
    }
    return () => abortarRef.current?.abort();
  }, [abierto, consultar]);

  useEffect(() => {
    if (!abierto || !consultaActiva || cargando || pedido?.estado === "Entregado") return undefined;
    const espera = Math.max(0, pausaHasta - Date.now());
    const timer = window.setTimeout(
      () => consultar(consultaActiva.numOrden, consultaActiva.telefono),
      espera > 0 ? espera : INTERVALO_MS,
    );
    return () => window.clearTimeout(timer);
  }, [abierto, consultaActiva, cargando, pedido?.estado, pausaHasta, consultar]);

  useEffect(() => {
    if (!pausaHasta) return undefined;
    const timer = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pausaHasta]);

  if (!abierto) return null;

  const enviarConsulta = (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!Number.isInteger(Number(numOrden)) || Number(numOrden) < 1) {
      setError("Ingresa un número de pedido válido.");
      return;
    }
    if (!/^9\d{8}$/.test(telefono.trim())) {
      setError("Ingresa un celular válido de 9 dígitos que empiece con 9.");
      return;
    }
    setPedido(null);
    setConsultaActiva({ numOrden: Number(numOrden), telefono: telefono.trim() });
    void consultar(numOrden, telefono);
  };

  const consultarOtro = () => {
    setPedido(null);
    setConsultaActiva(null);
    setUltimaActualizacion(null);
    setError("");
    setNumOrden("");
    setTelefono("");
  };

  const estadoActual = ESTADOS.indexOf(pedido?.estado || "");
  const segundosEspera = Math.max(0, Math.ceil((pausaHasta - ahora) / 1000));
  const enEspera = segundosEspera > 0;

  return (
    <div
      className="store-tracking-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget && !cargando) cerrar();
      }}
    >
      <section
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tracking-title"
        aria-busy={cargando}
        tabIndex={-1}
        className="store-tracking-dialog w-full max-w-xl max-h-[94vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="tracking-title" className="text-2xl font-bold text-red-700">Seguimiento de pedido</h2>
            <p className="mt-1 text-sm text-gray-600">Consulta el estado con tu número de pedido y celular.</p>
          </div>
          <Button type="button" onClick={() => !cargando && cerrar()} disabled={cargando} aria-label="Cerrar seguimiento" className="h-11 w-11 rounded-full text-3xl leading-none hover:bg-gray-100 disabled:opacity-50">×</Button>
        </div>

        <form noValidate onSubmit={enviarConsulta} className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="text-sm font-semibold text-gray-700" htmlFor="tracking-numero">
            N° de pedido
            <Input id="tracking-numero" type="number" min="1" step="1" required inputMode="numeric"
              value={numOrden} onChange={evento => setNumOrden(evento.target.value)}
              placeholder="Ej. 20" className="mt-1 min-h-11 w-full rounded-lg border p-3 text-base" />
          </label>
          <label className="text-sm font-semibold text-gray-700" htmlFor="tracking-telefono">
            Celular
            <Input id="tracking-telefono" type="tel" inputMode="numeric" autoComplete="tel" required
              maxLength={9} pattern="9[0-9]{8}" value={telefono}
              onChange={evento => setTelefono(evento.target.value.replace(/\D/g, "").slice(0, 9))}
              placeholder="987654321" className="mt-1 min-h-11 w-full rounded-lg border p-3 text-base" />
          </label>
          <Button type="submit" disabled={cargando || enEspera}
            className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-3 font-bold text-white hover:bg-red-800 disabled:opacity-60">
            {pedido && <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 11a8 8 0 0 0-14.9-4M4 4v4h4M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4" /></svg>}
            {cargando ? "Consultando…" : enEspera ? `Espera ${segundosEspera}s` : pedido ? "Actualizar" : "Consultar"}
          </Button>
        </form>

        {cargando && <p className="mt-4 text-sm text-gray-600" role="status">Consultando el estado del pedido…</p>}
        {error && <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert" aria-live="assertive">{error}</p>}

        {pedido && (
          <div className="mt-5 rounded-xl border bg-gray-50 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-gray-600">Pedido N°</p>
                <p className="text-3xl font-extrabold text-gray-900">{pedido.numOrden}</p>
              </div>
              <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-800" role="status">{pedido.estado}</span>
            </div>
            <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Progreso del pedido">
              {ESTADOS.map((estado, indice) => {
                const completado = estadoActual >= 0 && indice < estadoActual;
                const actual = indice === estadoActual;
                return (
                  <li key={estado} aria-current={actual ? "step" : undefined} className="text-center">
                    <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${completado || actual ? "bg-green-700 text-white" : "bg-gray-200 text-gray-600"}`}>
                      {completado ? "✓" : indice + 1}
                    </span>
                    <span className={`mt-2 block text-xs leading-tight ${actual ? "font-bold text-green-800" : "text-gray-600"}`}>{estado}</span>
                  </li>
                );
              })}
            </ol>
            <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between gap-3"><dt className="font-semibold">Entrega</dt><dd>{traducirTipoEntrega(pedido.tipoEntrega)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-semibold">Fecha</dt><dd>{formatearFechaPedido(pedido.fecha)}</dd></div>
            </dl>
            {ultimaActualizacion && <p className="mt-3 text-xs text-gray-600" role="status">Última actualización: {horaLima(ultimaActualizacion)}</p>}
            {pedido.estado === "Entregado" && <p className="mt-3 text-sm font-semibold text-green-800" role="status">El pedido fue entregado. El seguimiento automático ha terminado.</p>}
            <Button type="button" onClick={consultarOtro} className="mt-4 min-h-11 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-white">
              Consultar otro pedido
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
