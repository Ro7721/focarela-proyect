export interface SeguimientoReciente {
  numOrden: number;
  telefono: string;
}

const CLAVE_ULTIMO_SEGUIMIENTO = "focarela_ultimo_seguimiento";

export function leerSeguimientoReciente(): SeguimientoReciente | null {
  try {
    localStorage.removeItem("focarela_ultimo_pedido_codigo");
    const valor = JSON.parse(localStorage.getItem(CLAVE_ULTIMO_SEGUIMIENTO) || "null");
    if (Number.isInteger(valor?.numOrden) && valor.numOrden > 0
      && /^9\d{8}$/.test(String(valor.telefono || ""))) {
      return { numOrden: valor.numOrden, telefono: String(valor.telefono) };
    }
  } catch {
    // El formulario permite continuar si el almacenamiento está bloqueado o corrupto.
  }
  return null;
}

export function guardarSeguimientoReciente(valor: SeguimientoReciente): void {
  try {
    localStorage.setItem(CLAVE_ULTIMO_SEGUIMIENTO, JSON.stringify(valor));
  } catch {
    // El seguimiento manual permanece disponible durante esta sesión.
  }
}

export function formatearFechaPedido(fecha: string): string {
  if (!fecha) return "—";
  const tieneZona = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(fecha);
  const fechaInterpretada = new Date(tieneZona ? fecha : `${fecha}-05:00`);
  if (Number.isNaN(fechaInterpretada.getTime())) return "—";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Lima",
  }).format(fechaInterpretada);
}

export function traducirTipoEntrega(tipoEntrega?: string): string {
  const normalizado = String(tipoEntrega || "").trim().toLocaleLowerCase("es-PE");
  if (["para llevar", "recojo", "recojo en tienda"].includes(normalizado)) return "Recojo en tienda";
  if (["delivery", "delivery a domicilio"].includes(normalizado)) return "Delivery a domicilio";
  return tipoEntrega || "—";
}
