import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import MainLayout from './components/layout/MainLayout';
import Home from './features/tienda/home';
import { useAuth } from './context/AuthContext';
import {
  ROUTES,
  getPagesForRole,
  normalizeRole,
  pathForPage,
  resolveRoute,
} from './config/navigation';

const Login = lazy(() => import('./features/auth/Login'));
const Dashboard = lazy(() => import('./features/dashboard/Dashboard'));
const Pedidos = lazy(() => import('./features/pedidos/Pedidos'));
const Cocina = lazy(() => import('./features/cocina/Cocina'));
const Caja = lazy(() => import('./features/caja/Caja'));
const Inventario = lazy(() => import('./features/inventario/Inventario'));
const Gastos = lazy(() => import('./features/gastos/Gastos'));
const WebAdmin = lazy(() => import('./features/webadmin/WebAdmin'));
const Reportes = lazy(() => import('./features/reportes/Reportes'));
const Usuarios = lazy(() => import('./features/usuarios/Usuarios'));
const Comprobantes = lazy(() => import('./features/comprobantes/Comprobantes'));

const PAGINAS = {
  Dashboard,
  Pedidos,
  Cocina,
  Caja,
  Inventario,
  Gastos,
  'Web Admin': WebAdmin,
  Reportes,
  Usuarios,
  Comprobantes,
};

function CargandoPanel() {
  return <div role="status" aria-live="polite" className="p-6">Cargando panel…</div>;
}

function App() {
  const { autenticado, usuario, cerrarSesion } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sesionExpirada, setSesionExpirada] = useState(false);

  useEffect(() => {
    const handleExpired = () => {
      setSesionExpirada(true);
      cerrarSesion();
    };

    window.addEventListener('focarela:sesion-expirada', handleExpired);
    return () => {
      window.removeEventListener('focarela:sesion-expirada', handleExpired);
    };
  }, [cerrarSesion]);

  const rol = normalizeRole(usuario?.rol);
  const route = resolveRoute(location.pathname, rol);
  const paginasPermitidas = useMemo(() => getPagesForRole(rol), [rol]);

  useEffect(() => {
    // Migra enlaces guardados con el enrutador hash anterior.
    if (window.location.hash.startsWith('#/admin')) {
      navigate(window.location.hash.slice(1), { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const rutaPersonal = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = rutaPersonal ? 'noindex, nofollow' : 'index, follow';
  }, [location.pathname]);

  // Normaliza rutas inválidas o reservadas para el rol actual.
  useEffect(() => {
    if (!autenticado) return;
    if (route.type === 'login' || route.type === 'unknown' || route.type === 'forbidden') {
      navigate(pathForPage(paginasPermitidas[0]?.name), { replace: true });
    }
  }, [autenticado, route.type, paginasPermitidas, navigate]);

  if (route.type === 'home') return <Home />;

  const cerrarSesionYVolver = () => {
    cerrarSesion();
    setSesionExpirada(false);
    navigate(ROUTES.LOGIN, { replace: true });
  };

  if (!autenticado) {
    return (
      <Suspense fallback={<CargandoPanel />}>
        <Login
          aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
          onLogin={() => setSesionExpirada(false)}
        />
      </Suspense>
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
          navigate(pathForPage(nombre));
        }
      }}
      aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
    >
      <Suspense fallback={<CargandoPanel />}>
        <Contenido />
      </Suspense>
    </MainLayout>
  );
}

export default App;
