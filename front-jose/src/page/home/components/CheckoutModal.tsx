import React, { useState } from "react";
import { CheckoutDatos } from "../home";
import { formatCurrency } from "../../../utils/format";
import { validateCheckout } from "../../../utils/validation";
import { getErrorMessage } from "../../../utils/errors";
import { useDialogA11y } from "../../../hooks/useDialogA11y";

interface Props {
  abierto: boolean;
  cerrar: () => void;
  carrito: any[];
  total: number;
  autenticado: boolean;
  confirmar: (datos: CheckoutDatos) => Promise<void>;
}

const DATOS_INICIALES = {
  nombre: "",
  telefono: "",
  correo: "",
  direccion: "",
  tipoEntrega: "Delivery",
  metodoPago: "Efectivo",
};

export default function CheckoutModal({
  abierto,
  cerrar,
  confirmar,
  carrito,
  total,
  autenticado,
}: Props) {
  const [datos, setDatos] = useState(DATOS_INICIALES);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const dialogoRef = useDialogA11y<HTMLFormElement>(abierto, () => {
    if (!enviando) cerrar();
  });

  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);

  const actualizar = (campo: keyof typeof DATOS_INICIALES, valor: string) => {
    setDatos(anterior => ({ ...anterior, [campo]: valor }));
    setErrores(anterior => ({ ...anterior, [campo]: "" }));
    setError("");
  };

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError("");

    const nuevosErrores = validateCheckout(datos);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      const primerCampo = Object.keys(nuevosErrores)[0];
      document.getElementById(`checkout-${primerCampo}`)?.focus();
      return;
    }

    if (!autenticado) {
      setError(
        "Inicia sesión con una cuenta autorizada desde el enlace superior y vuelve a la tienda. Tu carrito se conserva."
      );
      return;
    }

    setEnviando(true);
    try {
      await confirmar({
        cliente: datos.nombre,
        telefono: datos.telefono,
        correo: datos.correo,
        direccion: datos.direccion,
        tipoEntrega: datos.tipoEntrega,
        metodoPago: datos.metodoPago,
      });
      setDatos(DATOS_INICIALES);
      setErrores({});
    } catch (err: any) {
      setError(getErrorMessage(err, "No se pudo registrar el pedido. Inténtalo nuevamente."));
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) return null;

  const esDelivery = datos.tipoEntrega === "Delivery";

  return (
    <div
      className="fixed inset-0 bg-black/50 flex justify-center items-start sm:items-center z-50 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget && !enviando) cerrar();
      }}
    >
      <form
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        aria-busy={enviando}
        tabIndex={-1}
        onSubmit={enviar}
        noValidate
        className="bg-white rounded-2xl w-full max-w-2xl p-5 sm:p-8 my-auto max-h-[94vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start gap-4 mb-5">
          <div>
            <h2 id="checkout-title" className="text-2xl sm:text-3xl font-bold text-red-700">
              Finalizar pedido
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {unidades} {unidades === 1 ? "producto" : "productos"} · Total{" "}
              <strong>{formatCurrency(total)}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => !enviando && cerrar()}
            disabled={enviando}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar el formulario de pedido"
          >
            ×
          </button>
        </div>

        {!autenticado && (
          <div
            className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
            role="status"
          >
            <strong>Se requiere una cuenta autorizada.</strong> El catálogo es público, pero el
            registro de pedidos usa el usuario del personal.{" "}
            <a href="#/admin/login" className="font-bold underline">
              Inicia sesión aquí
            </a>{" "}
            y vuelve a la tienda; el carrito se mantiene en esta pestaña.
          </div>
        )}

        <fieldset className="mb-5" disabled={enviando}>
          <legend className="font-bold text-lg mb-3">Datos de contacto</legend>

          <div className="mb-4">
            <label htmlFor="checkout-nombre" className="font-semibold">
              Nombre completo <span aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-nombre"
              name="nombre"
              autoComplete="name"
              maxLength={100}
              value={datos.nombre}
              onChange={evento => actualizar("nombre", evento.target.value)}
              className={`w-full border rounded-lg p-3 mt-2 ${
                errores.nombre ? "border-red-600" : ""
              }`}
              aria-invalid={Boolean(errores.nombre)}
              aria-describedby={errores.nombre ? "checkout-nombre-error" : undefined}
              required
            />
            {errores.nombre && (
              <p id="checkout-nombre-error" className="text-red-700 text-sm mt-1" role="alert">
                {errores.nombre}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-telefono" className="font-semibold">
                Teléfono / celular <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-telefono"
                name="telefono"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={9}
                placeholder="9XXXXXXXX"
                value={datos.telefono}
                onChange={evento =>
                  actualizar("telefono", evento.target.value.replace(/\D/g, ""))
                }
                className={`w-full border rounded-lg p-3 mt-2 ${
                  errores.telefono ? "border-red-600" : ""
                }`}
                aria-invalid={Boolean(errores.telefono)}
                aria-describedby={errores.telefono ? "checkout-telefono-error" : undefined}
                required
              />
              {errores.telefono && (
                <p id="checkout-telefono-error" className="text-red-700 text-sm mt-1" role="alert">
                  {errores.telefono}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-correo" className="font-semibold">
                Correo electrónico <span className="text-gray-500 font-normal">(opcional)</span>
              </label>
              <input
                id="checkout-correo"
                name="correo"
                type="email"
                autoComplete="email"
                maxLength={150}
                value={datos.correo}
                onChange={evento => actualizar("correo", evento.target.value)}
                className={`w-full border rounded-lg p-3 mt-2 ${
                  errores.correo ? "border-red-600" : ""
                }`}
                aria-invalid={Boolean(errores.correo)}
                aria-describedby={errores.correo ? "checkout-correo-error" : undefined}
              />
              {errores.correo && (
                <p id="checkout-correo-error" className="text-red-700 text-sm mt-1" role="alert">
                  {errores.correo}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className="mb-5" disabled={enviando}>
          <legend className="font-bold text-lg mb-3">Entrega y pago</legend>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-tipoEntrega" className="font-semibold">
                ¿Cómo lo recibes? <span aria-hidden="true">*</span>
              </label>
              <select
                id="checkout-tipoEntrega"
                name="tipoEntrega"
                value={datos.tipoEntrega}
                onChange={evento => actualizar("tipoEntrega", evento.target.value)}
                className="w-full border rounded-lg p-3 mt-2"
              >
                <option value="Delivery">Delivery a domicilio</option>
                <option value="Para llevar">Recojo en tienda</option>
              </select>
            </div>

            <div>
              <label htmlFor="checkout-metodoPago" className="font-semibold">
                Método de pago preferido
              </label>
              <select
                id="checkout-metodoPago"
                name="metodoPago"
                value={datos.metodoPago}
                onChange={evento => actualizar("metodoPago", evento.target.value)}
                className="w-full border rounded-lg p-3 mt-2"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Yape/Plin">Yape / Plin</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="checkout-direccion" className="font-semibold">
              {esDelivery ? "Dirección de entrega" : "Referencia para el recojo"}{" "}
              {esDelivery && <span aria-hidden="true">*</span>}
            </label>
            <textarea
              id="checkout-direccion"
              name="direccion"
              autoComplete="street-address"
              maxLength={200}
              rows={3}
              value={datos.direccion}
              onChange={evento => actualizar("direccion", evento.target.value)}
              className={`w-full border rounded-lg p-3 mt-2 ${
                errores.direccion ? "border-red-600" : ""
              }`}
              aria-invalid={Boolean(errores.direccion)}
              aria-describedby={
                errores.direccion ? "checkout-direccion-error" : "checkout-direccion-ayuda"
              }
              placeholder={
                esDelivery
                  ? "Calle, número, referencia del domicilio"
                  : "Ej. A nombre de María, recojo a las 20:00"
              }
            />
            {errores.direccion ? (
              <p id="checkout-direccion-error" className="text-red-700 text-sm mt-1" role="alert">
                {errores.direccion}
              </p>
            ) : (
              <p id="checkout-direccion-ayuda" className="text-gray-500 text-sm mt-1">
                {esDelivery
                  ? "Incluye una referencia para que el repartidor llegue más rápido."
                  : "Opcional. Nos ayuda a identificar tu pedido al momento de recogerlo."}
              </p>
            )}
          </div>
        </fieldset>

        <div className="rounded-xl bg-gray-50 p-4 mb-5">
          <p className="font-semibold mb-2">Resumen del pedido</p>
          <ul className="space-y-1 text-sm text-gray-700">
            {carrito.map(item => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.cantidad} × {item.nombre}
                </span>
                <span>{formatCurrency(item.precio * item.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between font-bold border-t mt-3 pt-3">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-red-800" role="alert">
            {error}
          </div>
        )}

        <p className="text-xs text-gray-500 mb-4">
          El pedido quedará registrado para preparación. El pago se coordina al recogerlo o al
          recibirlo. Los precios finales se validan en el servidor.
        </p>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={cerrar}
            disabled={enviando}
            className="px-6 py-3 rounded-lg border font-semibold"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={enviando || !autenticado}
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800 font-semibold disabled:bg-gray-400"
          >
            {enviando ? "Registrando pedido…" : `Confirmar pedido · ${formatCurrency(total)}`}
          </button>
        </div>

        {!autenticado && (
          <p className="text-xs text-amber-800 mt-2 text-right">
            El botón se habilita al iniciar sesión con una cuenta autorizada.
          </p>
        )}
      </form>
    </div>
  );
}
