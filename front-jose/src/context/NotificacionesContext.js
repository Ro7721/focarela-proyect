import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import './notificaciones.css';

const NotificacionesContext = createContext(null);
const ICONOS = { exito: '✓', error: '!', advertencia: '!' };

function Aviso({ aviso, cerrar }) {
  useEffect(() => {
    const timer = window.setTimeout(() => cerrar(aviso.id), aviso.tipo === 'error' ? 8000 : 4000);
    return () => window.clearTimeout(timer);
  }, [aviso.id, aviso.tipo, cerrar]);

  return <div className={`notificacion notificacion-${aviso.tipo}`}>
    <span className="notificacion-icono" aria-hidden="true">{ICONOS[aviso.tipo]}</span>
    <span>{aviso.texto}</span>
    <button type="button" onClick={() => cerrar(aviso.id)} aria-label="Cerrar notificación">×</button>
  </div>;
}

export function NotificacionesProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const siguiente = useRef(0);
  const cerrar = useCallback(id => setAvisos(actuales => actuales.filter(aviso => aviso.id !== id)), []);
  const notificar = useCallback((texto, tipo = 'exito') => {
    if (!texto) return;
    const nivel = Object.prototype.hasOwnProperty.call(ICONOS, tipo) ? tipo : 'advertencia';
    const aviso = { id: ++siguiente.current, texto, tipo: nivel };
    setAvisos(actuales => [...actuales, aviso]);
  }, []);
  return <NotificacionesContext.Provider value={notificar}>
    {children}
    <aside className="notificaciones" aria-label="Notificaciones">
      <div role="status" aria-live="polite" aria-relevant="additions">
        {avisos.filter(a => a.tipo !== 'error').map(aviso => <Aviso key={aviso.id} aviso={aviso} cerrar={cerrar} />)}
      </div>
      <div role="alert" aria-live="assertive" aria-relevant="additions">
        {avisos.filter(a => a.tipo === 'error').map(aviso => <Aviso key={aviso.id} aviso={aviso} cerrar={cerrar} />)}
      </div>
    </aside>
  </NotificacionesContext.Provider>;
}

export function useNotificar() {
  const notificar = useContext(NotificacionesContext);
  if (!notificar) throw new Error('Falta NotificacionesProvider.');
  return notificar;
}

// Adapta los avisos de resultado existentes al sistema global.
export function useAvisoResultado() {
  const notificar = useNotificar();
  const avisar = useCallback(valor => {
    if (!valor) return;
    if (typeof valor === 'string') notificar(valor);
    else notificar(valor.texto, valor.tipo || 'exito');
  }, [notificar]);
  return [null, avisar];
}
