import React, { useState } from 'react';
import './Login.css';
import logoFocarela from '../../assets/logo_focarela.png';
import { useAuth } from '../../context/AuthContext';
import { login } from '../../api/usuario/apiusuario';

function Login({ onLogin, aviso = '' }) {
  const { iniciarSesion } = useAuth();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    const email = correo.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      setError('Ingresa un correo válido y tu contraseña.');
      return;
    }
    setCargando(true);
    try {
      const response = await login(email, password);
      if (!response?.token || response.type === 'error') {
        throw new Error(response?.listMessage?.join(' ') || 'Correo o contraseña incorrectos.');
      }
      iniciarSesion(response);
      onLogin();
    } catch (e) {
      setError(e.message || 'No se pudo iniciar sesión. Inténtalo nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="login-bg">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-left"><img src={logoFocarela} alt="Focarela Pizza's" className="logo-imagen" /></div>
        <form className="login-right" onSubmit={handleLogin} noValidate>
          <p className="login-eyebrow">PANEL DE GESTIÓN</p>
          <h1 id="login-title" className="login-titulo">Iniciar sesión</h1>
          <p className="login-subtitulo">Accede con las credenciales de tu cuenta.</p>
          {aviso && <p className="login-error" role="status">{aviso}</p>}
          <div className="login-field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input id="login-email" type="email" autoComplete="username" inputMode="email" placeholder="nombre@focarela.com" value={correo} onChange={e => setCorreo(e.target.value)} disabled={cargando} required maxLength={150} />
          </div>
          <div className="login-field">
            <label htmlFor="login-password">Contraseña</label>
            <input id="login-password" type="password" autoComplete="current-password" placeholder="Tu contraseña" value={password} onChange={e => setPassword(e.target.value)} disabled={cargando} required maxLength={128} />
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="login-button" type="submit" disabled={cargando}>{cargando ? 'Verificando…' : 'Ingresar'}</button>
          <p className="login-demo">Focarela Pizza's · Gestión segura</p>
        </form>
      </section>
    </main>
  );
}

export default Login;
