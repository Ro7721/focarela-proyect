import React from 'react';
import './Topbar.css';

function Topbar({ titulo, usuario, rol }) {
  const nombre = usuario?.nombreCompleto
    || [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ')
    || 'Usuario';
  const iniciales = nombre.split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toUpperCase();
  const etiquetasRol = {
    ADMIN: 'Administrador',
    ADMINISTRADOR: 'Administrador',
    AMIN: 'Administrador',
    CAJERO: 'Cajero',
    COCINA: 'Cocina',
  };
  const etiquetaRol = etiquetasRol[rol] || rol || 'Personal';

  return (
    <div className="topbar-global">
      <span className="topbar-titulo">{titulo}</span>
      <div className="topbar-user">
        <div className="topbar-user-info">
          <span className="topbar-user-name">{nombre}</span>
          <span className="topbar-user-role">{etiquetaRol}</span>
        </div>
        <div className="topbar-avatar" aria-hidden="true">{iniciales}</div>
      </div>
    </div>
  );
}

export default Topbar;