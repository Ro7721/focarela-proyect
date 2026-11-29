import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Home from './page/home/home';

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

function PanelAdmin() {
  const [logueado, setLogueado] = useState(false);
  const [pagina, setPagina] = useState('Dashboard');

  if (!logueado) {
    return <Login onLogin={() => setLogueado(true)} />;
  }

  return (
    <MainLayout pagina={pagina} onCambiarPagina={setPagina}>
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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/cliente" element={<Home />} />
        <Route path="/admin" element={<PanelAdmin />} />
        <Route path="/" element={<Navigate to="/cliente" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;