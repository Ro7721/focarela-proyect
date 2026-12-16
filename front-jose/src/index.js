import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { NotificacionesProvider } from './context/NotificacionesContext';
import { AuthProvider } from './context/AuthContext';
import { BrowserRouter } from 'react-router-dom';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <NotificacionesProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
      </NotificacionesProvider>
    </BrowserRouter>
  </React.StrictMode>
);
