import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const DEFAULT_USER = {
  idUsuario: 1,
  nombre: 'Administrador',
  usuario: 'admin',
  rol: 'ADMIN'
};

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const guardado = localStorage.getItem('focarela_usuario');
      return guardado ? JSON.parse(guardado) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  });

  const iniciarSesion = (datosUsuario) => {
    const user = datosUsuario || DEFAULT_USER;
    setUsuario(user);
    try {
      localStorage.setItem('focarela_usuario', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }
  };

  const cerrarSesion = () => {
    setUsuario(null);
    try {
      localStorage.removeItem('focarela_usuario');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
}
