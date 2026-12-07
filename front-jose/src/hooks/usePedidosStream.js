import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import environment from '../config/environment';
import { normalizeRole, ROUTES } from '../config/navigation';

const ROLES_STREAM = new Set(['ADMIN', 'CAJERO', 'COCINA']);
const EVENTOS_PEDIDO = ['pedido_creado', 'pedido_actualizado'];
const REINTENTO_MS = 3000;

function fechaExpiracion(usuario) {
  const explicita = Date.parse(usuario?.expiresAt || '');
  if (Number.isFinite(explicita)) return explicita;

  try {
    const payload = usuario.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const jwt = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return Number(jwt.exp) * 1000;
  } catch {
    return 0;
  }
}

export default function usePedidosStream(activo = true) {
  const { token, usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const [estado, setEstado] = useState('reconectando');
  const rol = normalizeRole(usuario?.rol);

  useEffect(() => {
    if (!activo || !token || !ROLES_STREAM.has(rol) || typeof EventSource === 'undefined') {
      setEstado('desconectado');
      return undefined;
    }

    let fuente;
    let reintento;
    let timerExpiracion;
    let desmontado = false;
    const base = (process.env.REACT_APP_API_URL || environment.api_url || '').replace(/\/$/, '');
    const expira = fechaExpiracion(usuario);

    const volverAlLogin = () => {
      if (desmontado) return;
      desmontado = true;
      fuente?.close();
      cerrarSesion();
      navigate(ROUTES.LOGIN, { replace: true });
    };

    const conectar = () => {
      if (desmontado) return;
      if (!expira || Date.now() >= expira) {
        volverAlLogin();
        return;
      }

      setEstado('reconectando');
      const url = `${base}/api/staff/pedidos/stream?token=${encodeURIComponent(token)}`;
      fuente = new EventSource(url);
      fuente.onopen = () => setEstado('en-vivo');
      fuente.onerror = () => {
        fuente?.close();
        setEstado('reconectando');
        if (Date.now() >= expira) {
          volverAlLogin();
          return;
        }
        window.clearTimeout(reintento);
        reintento = window.setTimeout(conectar, REINTENTO_MS);
      };

      EVENTOS_PEDIDO.forEach(nombre => {
        fuente.addEventListener(nombre, evento => {
          try {
            const payload = JSON.parse(evento.data);
            window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados', {
              detail: { tipo: nombre, ...payload },
            }));
          } catch {
            window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
          }
        });
      });
    };

    if (!expira || Date.now() >= expira) {
      volverAlLogin();
      return undefined;
    }
    timerExpiracion = window.setTimeout(volverAlLogin, Math.max(0, expira - Date.now()));
    conectar();

    return () => {
      desmontado = true;
      fuente?.close();
      window.clearTimeout(reintento);
      window.clearTimeout(timerExpiracion);
    };
  }, [activo, token, usuario, rol, cerrarSesion, navigate]);

  return estado;
}
