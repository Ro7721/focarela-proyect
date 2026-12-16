import React, { useState } from "react";
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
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
  confirmar: (datos: CheckoutDatos) => Promise<void>;
}

const DATOS_INICIALES = {
  nombre: "",
  telefono: "",
  direccion: "",
  tipoEntrega: "DELIVERY",
};

export default function CheckoutModal({
  abierto,
  cerrar,
  confirmar,
  carrito,
  total,
}: Props) {
  const [datos, setDatos] = useState(DATOS_INICIALES);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const dialogoRef = useDialogA11y<HTMLFormElement>(abierto, () => {
    if (enviando) return;
    if (confirmando) setConfirmando(false);
    else cerrar();
  });

  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);

  const actualizar = (campo: keyof typeof DATOS_INICIALES, valor: string) => {
    setDatos(anterior => ({ ...anterior, [campo]: valor }));
    setErrores(anterior => ({ ...anterior, [campo]: "" }));
    setError("");
  };

  const revisar = (evento: React.FormEvent) => {
    evento.preventDefault();
    setError("");

    const nuevosErrores = validateCheckout(datos);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      const primerCampo = Object.keys(nuevosErrores)[0];
      document.getElementById(`checkout-${primerCampo}`)?.focus();
      return;
    }

    setConfirmando(true);
  };

  const enviar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!confirmando || enviando) return;
    setError("");
    setEnviando(true);
    try {
      await confirmar({
        nombre: datos.nombre,
        telefono: datos.telefono,
        direccion: datos.direccion,
        tipoEntrega: datos.tipoEntrega,
      });
      setDatos(DATOS_INICIALES);
      setErrores({});
      setConfirmando(false);
    } catch (err: any) {
      setError(getErrorMessage(err, "No se pudo registrar el pedido. Inténtalo nuevamente."));
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto) return null;

  const esDelivery = datos.tipoEntrega === "DELIVERY";
  const cerrarCheckout = () => {
    if (enviando) return;
    setConfirmando(false);
    cerrar();
  };

  return (
    <div
      className="checkout-overlay fixed inset-0 bg-black/50 flex justify-center items-start sm:items-center z-50 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={evento => {
        if (evento.target === evento.currentTarget && !enviando) cerrarCheckout();
      }}
    >
      <form
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        aria-busy={enviando}
        tabIndex={-1}
        onSubmit={confirmando ? enviar : revisar}
        noValidate
        className="checkout-dialog bg-white rounded-2xl w-full max-w-2xl p-5 sm:p-8 my-auto max-h-[94vh] overflow-y-auto"
      >
        <div className="flex justify-between items-start gap-4 mb-5">
          <div>
            <h2 id="checkout-title" className="text-2xl sm:text-3xl font-bold text-red-700">
              {confirmando ? "Confirma tu pedido" : "Finalizar pedido"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {unidades} {unidades === 1 ? "producto" : "productos"} · Total{" "}
              <strong>{formatCurrency(total)}</strong>
            </p>
          </div>

          <Button
            type="button"
            onClick={cerrarCheckout}
            disabled={enviando}
            className="text-3xl leading-none w-11 h-11 rounded-full hover:bg-gray-100"
            aria-label="Cerrar el formulario de pedido"
          >
            ×
          </Button>
        </div>

        {!confirmando ? <>
        <fieldset className="mb-5" disabled={enviando}>
          <legend className="font-bold text-lg mb-3">Datos de contacto</legend>

          <div className="mb-4">
            <label htmlFor="checkout-nombre" className="font-semibold">
              Nombre completo <span aria-hidden="true">*</span>
            </label>
            <Input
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
              <Input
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
                <option value="DELIVERY">Delivery a domicilio</option>
                <option value="RECOJO">Recojo en tienda</option>
              </select>
            </div>
          </div>

          {esDelivery && <div className="mt-4">
            <label htmlFor="checkout-direccion" className="font-semibold">
              Dirección de entrega <span aria-hidden="true">*</span>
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
              placeholder="Calle, número, referencia del domicilio"
            />
            {errores.direccion ? (
              <p id="checkout-direccion-error" className="text-red-700 text-sm mt-1" role="alert">
                {errores.direccion}
              </p>
            ) : (
              <p id="checkout-direccion-ayuda" className="text-gray-500 text-sm mt-1">
                Incluye una referencia para que el repartidor llegue más rápido.
              </p>
            )}
          </div>}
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
        </> : (
          <section aria-label="Revisión final del pedido" className="mb-5">
            <p className="mb-3 text-gray-700">Revisa los productos y los datos antes de registrar el pedido.</p>
            <div className="rounded-xl border bg-gray-50 p-4">
              <h3 className="font-bold mb-3">Productos</h3>
              <ul className="space-y-3 text-sm text-gray-700">
                {carrito.map(item => (
                  <li key={item.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b pb-2 last:border-0">
                    <span>{item.cantidad} × {item.nombre}</span>
                    <span className="text-right">
                      <span className="block">Unitario: {formatCurrency(item.precio)}</span>
                      <strong>Subtotal: {formatCurrency(item.precio * item.cantidad)}</strong>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t pt-3 font-bold">
                <span>Total</span><span>{formatCurrency(total)}</span>
              </div>
            </div>
            <div className="mt-4 rounded-xl border p-4">
              <h3 className="font-bold mb-2">Entrega y contacto</h3>
              <dl className="space-y-1 text-sm">
                <div><dt className="inline font-semibold">Entrega: </dt><dd className="inline">{esDelivery ? "Delivery a domicilio" : "Recojo en tienda"}</dd></div>
                <div><dt className="inline font-semibold">Nombre: </dt><dd className="inline">{datos.nombre.trim()}</dd></div>
                <div><dt className="inline font-semibold">Teléfono: </dt><dd className="inline">{datos.telefono.trim()}</dd></div>
                {esDelivery && <div><dt className="inline font-semibold">Dirección: </dt><dd className="inline">{datos.direccion.trim()}</dd></div>}
              </dl>
            </div>
            <p className="mt-3 text-xs text-gray-500">El servidor volverá a validar los precios al registrar el pedido.</p>
          </section>
        )}

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-red-800" role="alert">
            {error}
          </div>
        )}

        {!confirmando && <p className="text-xs text-gray-500 mb-4">
          El pedido quedará registrado para preparación. El pago se coordina al recogerlo o al
          recibirlo. Los precios finales se validan en el servidor.
        </p>}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
          <Button
            type="button"
            onClick={confirmando ? () => setConfirmando(false) : cerrarCheckout}
            disabled={enviando}
            className="px-6 py-3 rounded-lg border font-semibold"
          >
            {confirmando ? "Volver a editar" : "Cancelar"}
          </Button>

          <Button
            type="submit"
            disabled={enviando}
            className="bg-red-700 text-white px-8 py-3 rounded-lg hover:bg-red-800 font-semibold disabled:bg-gray-400"
          >
            {enviando ? "Registrando pedido…" : confirmando ? "Confirmar pedido" : `Revisar pedido · ${formatCurrency(total)}`}
          </Button>
        </div>

      </form>
    </div>
  );
}
