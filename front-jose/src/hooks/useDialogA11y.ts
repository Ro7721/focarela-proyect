import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Comportamiento común de diálogos: foco inicial, trampa de foco, cierre con
 * Escape, bloqueo del scroll de fondo y restauración del foco al cerrar.
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>(
  abierto: boolean,
  cerrar: () => void
) {
  const ref = useRef<T>(null);
  const cerrarRef = useRef(cerrar);

  cerrarRef.current = cerrar;

  useEffect(() => {
    if (!abierto) return undefined;

    const anterior = document.activeElement as HTMLElement | null;
    const nodo = ref.current;
    if (!nodo) return undefined;

    const obtenerEnfocables = () =>
      Array.from(nodo.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        elemento => !elemento.hasAttribute("hidden") && elemento.offsetParent !== null
      );

    const primero = obtenerEnfocables()[0];
    (primero || nodo).focus();

    const onKeyDown = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        cerrarRef.current();
        return;
      }

      if (evento.key !== "Tab") return;

      const enfocables = obtenerEnfocables();
      if (enfocables.length === 0) {
        evento.preventDefault();
        return;
      }

      const primerElemento = enfocables[0];
      const ultimoElemento = enfocables[enfocables.length - 1];
      const activo = document.activeElement;

      if (evento.shiftKey && (activo === primerElemento || activo === nodo)) {
        evento.preventDefault();
        ultimoElemento.focus();
      } else if (!evento.shiftKey && activo === ultimoElemento) {
        evento.preventDefault();
        primerElemento.focus();
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflowAnterior;
      anterior?.focus?.();
    };
  }, [abierto]);

  return ref;
}
