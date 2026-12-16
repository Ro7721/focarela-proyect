import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import Button from '../ui/Button';
import { getRoleName, normalizeRole } from '../../config/navigation';
import './Topbar.css';

function obtenerNombre(usuario) {
  const nombreCompleto = String(usuario?.nombreCompleto || '').trim();
  if (nombreCompleto) return nombreCompleto;
  return [usuario?.nombre, usuario?.apellido].map(valor => String(valor || '').trim())
    .filter(Boolean).join(' ') || usuario?.correo || 'Usuario';
}

function obtenerIniciales(nombre) {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2)
    .map(palabra => palabra.charAt(0).toLocaleUpperCase('es-PE')).join('') || 'U';
}

export default function Topbar({ titulo, rol: rolProp, usuario, onCerrarSesion }) {
  const rol = normalizeRole(rolProp || usuario?.rol);
  const nombreRol = getRoleName(rol);
  const nombre = obtenerNombre(usuario);
  const claseRol = {
    ADMIN: 'administrador',
    CAJERO: 'cajero',
    COCINA: 'cocina',
  }[rol] || 'desconocido';

  return (
    <header className="topbar-global" aria-label="Barra superior del panel">
      <div className="topbar-contexto">
        <p className="topbar-eyebrow">FOCARELA · PANEL DE GESTIÓN</p>
        <p className="topbar-titulo">{titulo || 'Panel de gestión'}</p>
      </div>

      <div className="topbar-user" role="group" aria-label="Cuenta actual">
        <div className="topbar-avatar" aria-hidden="true">{obtenerIniciales(nombre)}</div>
        <div className="topbar-user-info">
          <span className="topbar-user-name" title={nombre}>{nombre}</span>
          <span className={`topbar-user-role ${claseRol}`}>
            <span className="topbar-role-dot" aria-hidden="true" />{nombreRol}
          </span>
        </div>
        <Button type="button" className="topbar-logout" onClick={onCerrarSesion}
          aria-label="Cerrar sesión" title="Cerrar sesión">
          <FontAwesomeIcon icon={faRightFromBracket} aria-hidden="true" />
          <span>Cerrar sesión</span>
        </Button>
      </div>
    </header>
  );
}
