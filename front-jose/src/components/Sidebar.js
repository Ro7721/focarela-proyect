import React from 'react';
import './Sidebar.css';
import logoFocarela from '../assets/logo_focarela.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faCoffee, faBox, faChartLine, faUser } from '@fortawesome/free-solid-svg-icons';
const menuItems = [
  { icon: <FontAwesomeIcon icon={faHome} />, label: 'Dashboard' },
  { icon: <FontAwesomeIcon icon={faCoffee} />, label: 'Pedidos' },
  { icon: <FontAwesomeIcon icon={faBox} />, label: 'Caja' },
  { icon: <FontAwesomeIcon icon={faChartLine} />, label: 'Inventario' },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'Gastos' },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'Web Admin' },
  { icon: <FontAwesomeIcon icon={faChartLine} />, label: 'Reportes' },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'SUNAT / Interno' },
  { icon: <FontAwesomeIcon icon={faUser} />, label: 'Usuarios' },
];

function Sidebar({ activo, onCambiarPagina }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <img src={logoFocarela} alt="Focarela" className="sidebar-logo-img" />
        <span className="sidebar-logo-text">FOCARELA</span>
      </div>
      <div className="sidebar-menu">
        {menuItems.map(item => (
          <div
            key={item.label}
            className={`sidebar-item ${activo === item.label ? 'activo' : ''}`}
            onClick={() => onCambiarPagina(item.label)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}
      </div>

      <div className="sidebar-footer">v1.0 • Abancay, Perú</div>
    </div>
  );
}

export default Sidebar;