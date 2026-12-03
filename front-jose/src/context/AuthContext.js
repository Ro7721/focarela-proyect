import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SESSION_KEY, leerSesion, guardarSesion, borrarSesion,
  decodificarJwt, notificarSesionExpirada,
} from '../utils/Session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesion);

  const expirar = useCallback(() => {
    borrarSesion();
    setSesion(null);
    notificarSesionExpirada();
  }, []);

  // Temporizador de expiración
  useEffect(() => {
    if (!sesion) return undefined;
    const tiempo = Date.parse(sesion.expiresAt) - Date.now();
    if (tiempo <= 0) { expirar(); return undefined; }
    const timer = window.setTimeout(expirar, tiempo);
    return () => window.clearTimeout(timer);
  }, [sesion, expirar]);

  // Los timers se atrasan si el PC se suspende: revisar al volver a la pestaña
  useEffect(() => {
    if (!sesion) return undefined;
    const revisar = () => {
      if (document.visibilityState === 'visible' && Date.parse(sesion.expiresAt) <= Date.now()) expirar();
    };
    document.addEventListener('visibilitychange', revisar);
    window.addEventListener('focus', revisar);
    return () => {
      document.removeEventListener('visibilitychange', revisar);
      window.removeEventListener('focus', revisar);
    };
  }, [sesion, expirar]);

  // Sincronizar sesión entre pestañas (localStorage)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_KEY || e.key === null) setSesion(leerSesion());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const iniciarSesion = useCallback((datos) => {
    if (!datos?.token) throw new Error('El servidor no devolvió un token de acceso.');
    const expJwt = decodificarJwt(datos.token)?.exp;
    const expiresAt =
      datos.expiresAt ||
      (expJwt ? new Date(expJwt * 1000).toISOString() : new Date(Date.now() + 15 * 60 * 1000).toISOString());
    const siguiente = { ...datos, expiresAt };
    guardarSesion(siguiente);
    setSesion(siguiente);
  }, []);

  const cerrarSesion = useCallback(() => {
    borrarSesion();
    setSesion(null);
  }, []);

  const value = useMemo(() => ({
    usuario: sesion
      ? { ...sesion, nombreCompleto: `${sesion.nombre || ''} ${sesion.apellido || ''}`.trim() }
      : null,
    token: sesion?.token || null,
    iniciarSesion,
    cerrarSesion,
    autenticado: Boolean(sesion),
  }), [sesion, iniciarSesion, cerrarSesion]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de un AuthProvider');
  return context;
}