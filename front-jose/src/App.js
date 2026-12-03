import React, { useEffect, useState } from 'react';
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

const ADMIN_LOGIN_PATH = '/admin/login';
const ADMIN_BASE_PATH = '/admin';
const access = {
  Dashboard: ['ADMIN', 'CAJERO', 'COCINA'], Pedidos: ['ADMIN', 'CAJERO', 'COCINA'],
  Caja: ['ADMIN', 'CAJERO'], Inventario: ['ADMIN'], Gastos: ['ADMIN'],
  'Web Admin': ['ADMIN'], Reportes: ['ADMIN'], Usuarios: ['ADMIN'], Comprobantes: ['ADMIN', 'CAJERO'],
};
const normalizarRol = rol => {
  const normalizado = String(rol || '').trim().toUpperCase().replace(/^ROLE_/, '');
  return ['ADMINISTRADOR', 'AMIN'].includes(normalizado) ? 'ADMIN' : normalizado;
};

function App() {
  const { autenticado, usuario, cerrarSesion } = useAuth();
  const [pagina, setPagina] = useState('Dashboard');
  const [path, setPath] = useState(window.location.pathname);
  const [sesionExpirada, setSesionExpirada] = useState(false);

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    const handleExpired = () => { setSesionExpirada(true); cerrarSesion(); };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('focarela:sesion-expirada', handleExpired);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('focarela:sesion-expirada', handleExpired);
    };
  }, [cerrarSesion]);

  // NUEVO: si ya hay sesión y entra a /admin/login, redirigir a /admin
  useEffect(() => {
    if (autenticado && path === ADMIN_LOGIN_PATH) {
      window.history.replaceState({}, '', ADMIN_BASE_PATH);
      setPath(ADMIN_BASE_PATH);
    }
  }, [autenticado, path]);

  const navegar = (nuevoPath, reemplazar = false) => {
    if (window.location.pathname !== nuevoPath) {
      window.history[reemplazar ? 'replaceState' : 'pushState']({}, '', nuevoPath);
      setPath(nuevoPath);
    }
  };

  if (path === '/') return <Home />;

  // CAMBIADO: antes era (path === ADMIN_LOGIN_PATH || !autenticado)
  if (!autenticado) {
    return <Login aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''} onLogin={() => { setSesionExpirada(false); setPagina('Dashboard'); navegar(ADMIN_BASE_PATH, true); }} />;
  }

  const rol = normalizarRol(usuario?.rol);
  const paginasPermitidas = Object.keys(access).filter(nombre => access[nombre].includes(rol));
  const paginaActual = paginasPermitidas.includes(pagina) ? pagina : (paginasPermitidas[0] || 'Pedidos');
  let contenido;
  switch (paginaActual) {
    case 'Pedidos': contenido = <Pedidos />; break;
    case 'Caja': contenido = <Caja />; break;
    case 'Inventario': contenido = <Inventario />; break;
    case 'Gastos': contenido = <Gastos />; break;
    case 'Web Admin': contenido = <WebAdmin />; break;
    case 'Reportes': contenido = <Reportes />; break;
    case 'Usuarios': contenido = <Usuarios />; break;
    case 'Comprobantes': contenido = <Comprobantes />; break;
    default: contenido = <Dashboard />;
  }

  return <MainLayout
    pagina={paginaActual}
    rol={rol}
    usuario={usuario}
    onCerrarSesion={() => { cerrarSesion(); setSesionExpirada(false); navegar(ADMIN_LOGIN_PATH, true); }}
    onCambiarPagina={nombre => {
      if (paginasPermitidas.includes(nombre)) setPagina(nombre);
      navegar(ADMIN_BASE_PATH, true);
    }}
    aviso={sesionExpirada ? 'Tu sesión expiró. Inicia sesión nuevamente.' : ''}
  >{contenido}</MainLayout>;
}

export default App;
