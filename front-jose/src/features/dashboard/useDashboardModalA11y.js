import { useEffect } from 'react';

export default function useDashboardModalA11y(modalRef, cerrar) {
  useEffect(() => {
    const elementoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.focus();
    function manejarTeclado(evento) {
      if (evento.key === 'Escape') cerrar();
      if (evento.key !== 'Tab') return;
      const elementos = modalRef.current?.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled)',
      );
      if (!elementos?.length) { evento.preventDefault(); return; }
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (evento.shiftKey && (document.activeElement === primero || document.activeElement === modalRef.current)) {
        evento.preventDefault(); ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault(); primero.focus();
      }
    }
    document.addEventListener('keydown', manejarTeclado);
    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener('keydown', manejarTeclado);
      if (elementoAnterior?.isConnected) elementoAnterior.focus();
    };
  }, [cerrar, modalRef]);
}
