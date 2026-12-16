import React, { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Button from '../ui/Button';
import { PAGES } from '../../config/navigation';
import './responsive-layout.css';

function MainLayout({ pagina, onCambiarPagina, children, rol, usuario, onCerrarSesion, aviso }) {
  const [sidebarAbierto, setSidebarAbierto] = useState(false);

  useEffect(() => {
    if (!sidebarAbierto) return undefined;
    const cerrarConEscape = evento => {
      if (evento.key === 'Escape') setSidebarAbierto(false);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [sidebarAbierto]);

  const cambiarPagina = nombre => {
    setSidebarAbierto(false);
    onCambiarPagina(nombre);
  };

  return (
    <div className="app-shell">
      <Button
        type="button"
        className="app-menu-toggle"
        aria-label={sidebarAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
        aria-controls="navegacion-personal"
        aria-expanded={sidebarAbierto}
        onClick={() => setSidebarAbierto(abierto => !abierto)}
      >
        <span aria-hidden="true">{sidebarAbierto ? '×' : '☰'}</span>
        <span>Menú</span>
      </Button>
      {sidebarAbierto && (
        <button
          type="button"
          className="app-sidebar-backdrop"
          aria-label="Cerrar menú de navegación"
          onClick={() => setSidebarAbierto(false)}
        />
      )}
      <Sidebar
        activo={pagina}
        onCambiarPagina={cambiarPagina}
        rol={rol}
        abierto={sidebarAbierto}
      />
      <div className="app-content">
        <Topbar titulo={PAGES[pagina]?.label || pagina} rol={rol} usuario={usuario}
          onCerrarSesion={onCerrarSesion} />
        {aviso && <div role="status" className="app-notice">{aviso}</div>}
        {children}
      </div>
    </div>
  );
}

export default MainLayout;
