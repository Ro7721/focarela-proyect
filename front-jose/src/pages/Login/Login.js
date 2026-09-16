import React, { useState } from 'react';
import './Login.css';
import logoFocarela from '../../assets/logo_focarela.png';
import { useAuth } from '../../context/AuthContext';
import { listarUsuarios, crearUsuario } from '../../api/usuario/apiusuario';

function Login({ onLogin }) {
  const { iniciarSesion } = useAuth();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleLogin = async () => {
    if (!usuario || !contrasena) {
      alert('Por favor ingresa usuario y contraseña');
      return;
    }

    setCargando(true);
    try {
      // 1. Acceso de administrador por defecto
      if (usuario === 'admin' && contrasena === 'focarela') {
        let userBd = null;
        try {
          const usuariosBd = await listarUsuarios();
          userBd = Array.isArray(usuariosBd) ? usuariosBd.find(u => u.rol?.toUpperCase().includes('ADMIN') || u.correo?.includes('admin')) : null;
          
          if (!userBd && Array.isArray(usuariosBd) && usuariosBd.length > 0) {
            userBd = usuariosBd[0];
          }

          if (!userBd) {
            // Crear usuario admin en la base de datos MySQL
            userBd = await crearUsuario({
              nombre: 'Administrador',
              apellido: 'Focarela',
              correo: 'admin@focarela.com',
              password: 'focarela',
              rol: 'ADMIN',
              estado: true,
            });
          }
        } catch (errBd) {
          console.warn('No se pudo verificar usuario en BD, usando credencial local:', errBd);
        }

        const datos = {
          idUsuario: userBd?.idUsuario || '1',
          nombre: userBd?.nombre || 'Administrador',
          usuario: 'admin',
          rol: userBd?.rol || 'ADMIN'
        };

        iniciarSesion(datos);
        onLogin();
        return;
      }

      // 2. Intentar buscar entre usuarios registrados en la base de datos
      const lista = await listarUsuarios();
      const match = (lista || []).find(
        u => (u.correo === usuario || u.nombre === usuario) && u.estado
      );

      if (match) {
        iniciarSesion({
          idUsuario: match.idUsuario,
          nombre: `${match.nombre} ${match.apellido || ''}`.trim(),
          usuario: match.correo,
          rol: match.rol || 'USUARIO'
        });
        onLogin();
      } else {
        alert('Usuario o contraseña incorrectos');
      }
    } catch (e) {
      alert('Error al iniciar sesión: ' + e.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="login-card">

        <div className="login-left">
          <img src={logoFocarela} alt="Focarela Pizza's" className="logo-imagen" />
        </div>

        <div className="login-right">
          <h2 className="login-titulo">Iniciar Sesión</h2>

          <div className="login-field">
            <label>👤 Usuario o Correo</label>
            <input
              type="text"
              placeholder="admin o correo"
              value={usuario}
              onChange={e => setUsuario(e.target.value)}
              disabled={cargando}
            />
          </div>

          <div className="login-field">
            <label>🔒 Contraseña</label>
            <input
              type="password"
              placeholder="••••••••"
              value={contrasena}
              onChange={e => setContrasena(e.target.value)}
              disabled={cargando}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
            />
          </div>

          <button className="login-button" onClick={handleLogin} disabled={cargando}>
            {cargando ? 'Verificando...' : '→ Ingresar'}
          </button>

          <p className="login-demo">
            Panel Administrativo Focarela Pizza's
          </p>
        </div>

      </div>
    </div>
  );
}

export default Login;