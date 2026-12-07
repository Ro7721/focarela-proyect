import React, { useEffect, useRef } from 'react';

// ==========================================
// COMPONENTE MODAL ACCESIBLE
// ==========================================

export default function Modal({
  titulo,
  children,
  cerrar,
  ocupado = false
}) {
  const modalRef = useRef(null);

  useEffect(() => {
    const elementoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    modalRef.current?.focus();

    return () => {
      document.body.style.overflow = overflowAnterior;

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, []);

  useEffect(() => {
    function manejarTeclado(evento) {
      if (evento.key === 'Escape' && !ocupado) {
        cerrar();
      }

      if (evento.key !== 'Tab') return;

      const modal = modalRef.current;

      const elementos = modal?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href]'
      );

      if (!elementos?.length) {
        evento.preventDefault();
        return;
      }

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (
        evento.shiftKey &&
        (
          document.activeElement === primero ||
          document.activeElement === modal
        )
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        document.activeElement === ultimo
      ) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [cerrar, ocupado]);

  return (
    <div className="pedido-modal-overlay">
      <section
        className="pedido-modal"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        ref={modalRef}
        tabIndex={-1}
      >
        <header className="pedido-modal-header">
          <h2>{titulo}</h2>

          <button
            type="button"
            className="pedido-cerrar"
            onClick={cerrar}
            disabled={ocupado}
            aria-label="Cerrar ventana"
          >
            ×
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}

