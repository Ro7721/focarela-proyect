import React, { useEffect, useMemo, useState } from 'react';

import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Pedidos from './pages/Pedidos/Pedidos';
import Caja from './pages/Caja/Caja';
import Inventario from './pages/Inventario/Inventario';
import Gastos from './pages/Gastos/Gastos';
import WebAdmin from './pages/WebAdmin/WebAdmin';
import Reportes from './pages/Reportes/Reportes';
import Usuarios from './pages/Usuarios/Usuarios';
import Comprobantes from './pages/Comprobantes/Comprobantes';
import MainLayout from './layout/MainLayout';
import Home from './page/home/home';
import { useAuth } from './context/AuthContext';
import {
  ROUTES,
  getPagesForRole,
  normalizeRole,
  pathForPage,
  resolveRoute,
} from './config/navigation';
import { getHashPath, migrateLegacyAdminPath, navegar } from './utils/router';

const PAGINAS = {
  Dashboard,
  Pedidos,
  Caja,
  Inventario,
  Gastos,
  'Web Admin': WebAdmin,
  Reportes,
  Usuarios,
  Comprobantes,
};

function App() {
  const { autenticado, usuario, cerrarSesion } = useAuth();
  const [ruta, setRuta] = useState(getHashPath);
  const [sesionExpirada, setSesionExpirada] = useState(false);

  useEffect(() => {
    const sincronizar = () => setRuta(getHashPath());
    const handleExpired = () => {
      setSesionExpirada(true);
      cerrarSesion();
    };

    window.addEventListener('hashchange', sincronizar);
    window.addEventListener('popstate', sincronizar);
    window.addEventListener('focarela:sesion-expirada', handleExpired);

    // Compatibilidad con enlaces antiguos /admin/...
    migrateLegacyAdminPath();
    sincronizar();

    return () => {
      window.removeEventListener('hashchange', sincronizar);
      window.removeEventListener('popstate', sincronizar);
      window.removeEventListener('focarela:sesion-expirada', handleExpired);
    };
  }, [cerrarSesion]);

  const rol = normalizeRole(usuario?.rol);
  const route = resolveRoute(ruta, rol);
  const paginasPermitidas = useMemo(() => getPagesForRole(rol), [rol]);

  // Normaliza rutas inválidas o reservadas para el rol actual.
  useEffect(() => {
    if (!autenticado) return;
    if (route.type === 'login' || route.type === 'unknown' || route.type === 'forbidden') {
      navegar(pathForPage(paginasPermitidas[0]?.name), { replace: true });
    }
  }, [autenticado, route.type, paginasPermitidas]);

  if (route.type === 'home') return <Home />;

  const cerrarSesionYVolver = () => {
    cerrarSesion();
    setSesionExpirada(false);
    navegar(ROUTES.LOGIN, { replace: true });
  };

  if (!autenticado) {
    return (
      <Login
        aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
        onLogin={() => setSesionExpirada(false)}
      />
    );
  }

  if (paginasPermitidas.length === 0) {
    return (
      <main style={{ maxWidth: 560, margin: '80px auto', padding: 24 }}>
        <h1>Acceso no habilitado</h1>
        <p role="alert">
          Tu cuenta no tiene un rol habilitado para usar el panel. Contacta al administrador.
        </p>
        <button type="button" onClick={cerrarSesionYVolver}>
          Volver al inicio de sesión
        </button>
      </main>
    );
  }

  const paginaActual = route.type === 'page' ? route.page : paginasPermitidas[0].name;
  const Contenido = PAGINAS[paginaActual] || Dashboard;

  return (
    <MainLayout
      pagina={paginaActual}
      rol={rol}
      usuario={usuario}
      onCerrarSesion={cerrarSesionYVolver}
      onCambiarPagina={nombre => {
        if (paginasPermitidas.some(pagina => pagina.name === nombre)) {
          navegar(pathForPage(nombre));
        }
      }}
      aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
    >
      <Contenido />
    </MainLayout>
  );
}

export default App;
