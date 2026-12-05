import React from 'react';
import './Sidebar.css';
import logoFocarela from '../assets/logo_focarela.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faCoffee, faBox, faChartLine, faUser, faReceipt, faSignOutAlt } from '@fortawesome/free-solid-svg-icons';
const menuItems = [
  { icon: <FontAwesomeIcon icon={faHome} />, label: 'Dashboard', roles: ['ADMIN', 'CAJERO', 'COCINA'] },
  { icon: <FontAwesomeIcon icon={faCoffee} />, label: 'Pedidos' },
  { icon: <FontAwesomeIcon icon={faBox} />, label: 'Caja', roles: ['ADMIN', 'CAJERO'] },
  { icon: <FontAwesomeIcon icon={faChartLine} />, label: 'Inventario', roles: ['ADMIN'] },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'Gastos', roles: ['ADMIN'] },
  { icon: <FontAwesomeIcon icon={faBox} />, label: 'Web Admin', roles: ['ADMIN'] },
  { icon: <FontAwesomeIcon icon={faChartLine} />, label: 'Reportes', roles: ['ADMIN'] },
  { icon: <FontAwesomeIcon icon={faReceipt} />, label: 'Comprobantes', roles: ['ADMIN', 'CAJERO'] },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'Usuarios', roles: ['ADMIN'] },
];

function Sidebar({ activo, onCambiarPagina, rol = 'ADMIN', usuario, onCerrarSesion }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <img src={logoFocarela} alt="Focarela" className="sidebar-logo-img" />
        <span className="sidebar-logo-text">FOCARELA</span>
      </div>
      <nav className="sidebar-menu" aria-label="Navegación principal">
        {menuItems.filter(item => !item.roles || item.roles.includes(rol)).map(item => (
          <button
            type="button"
            key={item.label}
            className={`sidebar-item ${activo === item.label ? 'activo' : ''}`}
            onClick={() => onCambiarPagina(item.label)}
            aria-current={activo === item.label ? 'page' : undefined}
            aria-label={item.label}
            title={item.label}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-account"><span className="sidebar-account-name">{usuario?.nombreCompleto || usuario?.nombre || 'Usuario'}</span><span className="sidebar-account-role">{rol}</span></div>
      <button type="button" className="sidebar-logout" onClick={onCerrarSesion}><FontAwesomeIcon icon={faSignOutAlt} /> Cerrar sesión</button>
      <div className="sidebar-footer">Focarela · Abancay, Perú</div>
    </div>
  );
}

export default Sidebar;
