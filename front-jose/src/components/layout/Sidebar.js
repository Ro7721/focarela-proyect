import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';

import './Sidebar.css';

import logoFocarela from '../../assets/logo_focarela.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome,
  faCoffee,
  faBox,
  faChartLine,
  faUser,
  faReceipt,
  faSignOutAlt,
} from '@fortawesome/free-solid-svg-icons';

import { getPagesForRole, getRoleName } from '../../config/navigation';

const ICONS = {
  home: faHome,
  coffee: faCoffee,
  box: faBox,
  chart: faChartLine,
  user: faUser,
  receipt: faReceipt,
};

function Sidebar({ activo, onCambiarPagina, rol = 'ADMIN', usuario, onCerrarSesion, abierto = false }) {
  const paginas = getPagesForRole(rol);

  return (
    <div id="navegacion-personal" className={`sidebar ${abierto ? 'sidebar-abierto' : ''}`}>
      <div className="sidebar-logo">
        <img src={logoFocarela} alt="Focarela" className="sidebar-logo-img" />
        <span className="sidebar-logo-text">FOCARELA</span>
      </div>

      <nav className="sidebar-menu" aria-label="Navegación principal">
        {paginas.map(pagina => (
          <Button
            type="button"
            key={pagina.name}
            className={`sidebar-item ${activo === pagina.name ? 'activo' : ''}`}
            onClick={() => onCambiarPagina(pagina.name)}
            aria-current={activo === pagina.name ? 'page' : undefined}
            aria-label={pagina.label}
            title={pagina.label}
          >
            <span className="sidebar-icon">
              <FontAwesomeIcon icon={ICONS[pagina.icon] || faBox} />
            </span>
            {pagina.label}
          </Button>
        ))}
      </nav>

      <div className="sidebar-account">
        <span className="sidebar-account-name">
          {usuario?.nombreCompleto || usuario?.nombre || 'Usuario'}
        </span>
        <span className="sidebar-account-role">{getRoleName(rol)}</span>
      </div>

      <Button type="button" className="sidebar-logout" onClick={onCerrarSesion}>
        <FontAwesomeIcon icon={faSignOutAlt} /> Cerrar sesión
      </Button>
      <Link className="sidebar-store-link" to="/">
        Ver tienda
      </Link>
      <div className="sidebar-footer">Focarela · Abancay, Perú</div>
    </div>
  );
}

export default Sidebar;
