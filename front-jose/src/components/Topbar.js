import React from 'react';

import './Topbar.css';

import { useAuth } from '../context/AuthContext';

// NOMBRES DE LOS ROLES

const ROLES = {
  ADMIN: 'Administrador',
  ADMINISTRADOR: 'Administrador',
  CAJERO: 'Cajero',
  COCINA: 'Personal de cocina'
};

// NORMALIZAR ROL

function normalizarRol(rol) {
  return String(rol ?? '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');
}

// OBTENER NOMBRE COMPLETO

function obtenerNombre(usuario) {
  const nombre = String(
    usuario?.nombre ?? ''
  ).trim();

  const apellido = String(
    usuario?.apellido ?? ''
  ).trim();

  return [nombre, apellido]
    .filter(Boolean)
    .join(' ');
}

// GENERAR INICIALES DEL USUARIO

function obtenerIniciales(usuario) {
  const nombre = String(
    usuario?.nombre ?? ''
  ).trim();

  const apellido = String(
    usuario?.apellido ?? ''
  ).trim();

  if (nombre && apellido) {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`
      .toUpperCase();
  }

  const nombreCompleto = nombre || apellido;

  if (nombreCompleto) {
    const palabras = nombreCompleto
      .split(/\s+/)
      .filter(Boolean);

    return palabras
      .slice(0, 2)
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase();
  }

  if (usuario?.correo) {
    return String(usuario.correo)
      .trim()
      .slice(0, 2)
      .toUpperCase() || 'U';
  }

  return 'U';
}

// COMPONENTE PRINCIPAL

function Topbar({ titulo }) {
  const { usuario } = useAuth();

  const nombreCompleto =
    obtenerNombre(usuario) ||
    usuario?.correo ||
    'Usuario';

  const rol = normalizarRol(usuario?.rol);

  const nombreRol = usuario
    ? ROLES[rol] || 'Rol no identificado'
    : 'Sesión no disponible';

  const iniciales = obtenerIniciales(usuario);

  const tituloPagina =
    String(titulo ?? '').trim() ||
    'Panel de gestión';

  const claseRol = {
    ADMIN: 'administrador',
    ADMINISTRADOR: 'administrador',
    CAJERO: 'cajero',
    COCINA: 'cocina'
  }[rol] || 'desconocido';

  return (
    <header
      className="topbar-global"
      aria-label="Encabezado del sistema"
    >

      {/* IDENTIFICACIÓN DEL MÓDULO */}

      <div className="topbar-contexto">

        <span className="topbar-eyebrow">
          FOCARELA · PANEL DE GESTIÓN
        </span>

        <span
          className="topbar-titulo"
          title={tituloPagina}
        >
          {tituloPagina}
        </span>

      </div>

      {/* INFORMACIÓN DEL USUARIO */}

      <div
        className="topbar-user"
        aria-label="Información de la cuenta actual"
      >

        <div className="topbar-user-info">

          <span
            className="topbar-user-name"
            title={nombreCompleto}
          >
            {nombreCompleto}
          </span>

          <span
            className={`topbar-user-role ${claseRol}`}
          >

            <span
              className="topbar-role-dot"
              aria-hidden="true"
            />

            {nombreRol}

          </span>

        </div>

        {/* AVATAR AUTOMÁTICO */}

        <div
          className="topbar-avatar"
          aria-hidden="true"
          title={nombreCompleto}
        >
          {iniciales}
        </div>

      </div>

    </header>
  );
}

export default Topbar;