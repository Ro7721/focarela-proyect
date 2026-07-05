import React, { useEffect, useState } from 'react';
import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Pedidos from './pages/Pedidos/Pedidos';
import Caja from './pages/Caja/Caja';
import Inventario from './pages/Inventario/Inventario';
import Gastos from './pages/Gastos/Gastos';
import WebAdmin from './pages/WebAdmin/WebAdmin';
import Reportes from './pages/Reportes/Reportes';
import SunatInterno from './pages/SunatInterno/SunatInterno';
import Usuarios from './pages/Usuarios/Usuarios';
import MainLayout from './layout/MainLayout';
import Home from './page/home/home';

const PUBLIC_PATH = '/';
const ADMIN_LOGIN_PATH = '/admin/login';
const ADMIN_BASE_PATH = '/admin';

function App() {
  const [logueado, setLogueado] = useState(false);
  const [pagina, setPagina] = useState('Dashboard');
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPath(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navegar = (nuevoPath) => {
    if (window.location.pathname !== nuevoPath) {
      window.history.pushState({}, '', nuevoPath);
      setPath(nuevoPath);
    }
  };

  if (path === PUBLIC_PATH) {
    return <Home />;
  }

  if (path === ADMIN_LOGIN_PATH) {
    return (
      <Login
        onLogin={() => {
          setLogueado(true);
          navegar(ADMIN_BASE_PATH);
        }}
      />
    );
  }

  if (!logueado) {
    return <Login onLogin={() => setLogueado(true)} />;
  }

  return (
    <MainLayout
      pagina={pagina}
      onCambiarPagina={(nuevaPagina) => {
        setPagina(nuevaPagina);
        navegar(ADMIN_BASE_PATH);
      }}
    >
      {pagina === 'Home' && <Home />}
      {pagina === 'Dashboard' && <Dashboard />}
      {pagina === 'Pedidos' && <Pedidos />}
      {pagina === 'Caja' && <Caja />}
      {pagina === 'Inventario' && <Inventario />}
      {pagina === 'Gastos' && <Gastos />}
      {pagina === 'Web Admin' && <WebAdmin />}
      {pagina === 'Reportes' && <Reportes />}
      {pagina === 'SUNAT / Interno' && <SunatInterno />}
      {pagina === 'Usuarios' && <Usuarios />}
    </MainLayout>
  );
}

export default App;
