import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const SESSION_KEY = 'focarela_session';

function leerSesion() {
  try {
    const value = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (!value?.token || !value?.expiresAt || Date.parse(value.expiresAt) <= Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return value;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesion);
  useEffect(() => {
    if (!sesion) return undefined;
    const tiempo = Date.parse(sesion.expiresAt) - Date.now();
    if (tiempo <= 0) {
      sessionStorage.removeItem(SESSION_KEY); setSesion(null);
      window.dispatchEvent(new Event('focarela:sesion-expirada'));
      return undefined;
    }
    const timer = window.setTimeout(() => {
      sessionStorage.removeItem(SESSION_KEY); setSesion(null);
      window.dispatchEvent(new Event('focarela:sesion-expirada'));
    }, tiempo);
    return () => window.clearTimeout(timer);
  }, [sesion]);
  const iniciarSesion = useCallback((datos) => {
    if (!datos?.token) throw new Error('El servidor no devolvió un token de acceso.');
    const siguiente = { ...datos, expiresAt: datos.expiresAt || new Date(Date.now() + 15 * 60 * 1000).toISOString() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(siguiente));
    setSesion(siguiente);
  }, []);
  const cerrarSesion = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSesion(null);
  }, []);

  const value = useMemo(() => ({
    usuario: sesion ? { ...sesion, nombreCompleto: `${sesion.nombre || ''} ${sesion.apellido || ''}`.trim() } : null,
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
