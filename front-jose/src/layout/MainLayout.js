import React from 'react';
import Sidebar from '../components/Sidebar';

function MainLayout({ pagina, onCambiarPagina, children, rol, usuario, onCerrarSesion, aviso }) {
  return (
    <div style={{ display: 'flex' }}>
      <Sidebar activo={pagina} onCambiarPagina={onCambiarPagina} rol={rol} usuario={usuario} onCerrarSesion={onCerrarSesion} />
      <div style={{ flex: 1 }}>
        {aviso && <div role="status" className="app-notice">{aviso}</div>}
        {children}
      </div>
    </div>
  );
}

export default MainLayout;
