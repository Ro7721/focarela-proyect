import React, { useRef, useState } from 'react';

import './Login.css';

import logoFocarela from '../../assets/logo_focarela.png';
import { useAuth } from '../../context/AuthContext';
import { login } from '../../services/api/usuario/apiusuario';
import Input from '../../components/ui/Input';

// MENSAJES DE ERROR

function obtenerMensajeError(error) {
  const estado = error?.response?.status;

  if (estado === 401 || estado === 403) {
    return 'No se pudo iniciar sesión. Verifica tus credenciales o consulta al administrador.';
  }

  if (estado === 429) {
    return 'Demasiados intentos de acceso. Inténtalo nuevamente más tarde.';
  }

  if (estado >= 500) {
    return 'El servidor no está disponible en este momento. Inténtalo más tarde.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión a Internet.';
  }

  return 'No se pudo iniciar sesión. Verifica tus credenciales e inténtalo nuevamente.';
}

// ICONO PARA MOSTRAR Y OCULTAR CONTRASEÑA

function IconoPassword({ visible }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c7 0 10 7 10 7a14.7 14.7 0 0 1-2.2 3.2" />
          <path d="M6.2 6.2C3.4 8.3 2 12 2 12s3 7 10 7a10 10 0 0 0 5.8-1.8" />
        </>
      ) : (
        <>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

// COMPONENTE PRINCIPAL

function Login({ onLogin, aviso = '' }) {
  const { iniciarSesion } = useAuth();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [cargando, setCargando] = useState(false);

  const [error, setError] = useState('');

  const [errores, setErrores] = useState({});

  const bloqueoLogin = useRef(false);

  const correoRef = useRef(null);
  const passwordRef = useRef(null);

  // VALIDAR CREDENCIALES

  function validarFormulario() {
    const nuevosErrores = {};

    const email = correo.trim();

    if (!email) {
      nuevosErrores.correo =
        'Ingresa tu correo electrónico.';

    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      nuevosErrores.correo =
        'Ingresa un correo electrónico válido.';
    }

    if (!password) {
      nuevosErrores.password =
        'Ingresa tu contraseña.';
    }

    setErrores(nuevosErrores);

    if (nuevosErrores.correo) {
      correoRef.current?.focus();

    } else if (nuevosErrores.password) {
      passwordRef.current?.focus();
    }

    return Object.keys(nuevosErrores).length === 0;
  }

  // LIMPIAR ERRORES AL CORREGIR LOS CAMPOS

  function cambiarCorreo(evento) {
    setCorreo(evento.target.value);

    setErrores(anterior => ({
      ...anterior,
      correo: ''
    }));

    setError('');
  }

  function cambiarPassword(evento) {
    setPassword(evento.target.value);

    setErrores(anterior => ({
      ...anterior,
      password: ''
    }));

    setError('');
  }

  // INICIAR SESIÓN

  async function handleLogin(evento) {
    evento.preventDefault();

    if (bloqueoLogin.current) return;

    setError('');

    if (!validarFormulario()) return;

    bloqueoLogin.current = true;
    setCargando(true);
    setMostrarPassword(false);

    try {
      const email = correo.trim().toLowerCase();

      const respuesta = await login(
        email,
        password
      );

      const datos = respuesta?.data ?? respuesta;

      const respuestaInvalida =
        !datos ||
        typeof datos.token !== 'string' ||
        !datos.token.trim() ||
        String(datos.type || '').toLowerCase() === 'error' ||
        datos.success === false;

      if (respuestaInvalida) {
        setError(
          'No se pudo iniciar sesión. Verifica tu correo y contraseña.'
        );

        return;
      }

      // Mantener la integración con AuthContext.

      await iniciarSesion(datos);

      setPassword('');

      if (typeof onLogin === 'function') {
        onLogin();
      }

    } catch (error) {
      setError(obtenerMensajeError(error));

    } finally {
      bloqueoLogin.current = false;
      setCargando(false);
    }
  }

  return (
    <main className="login-bg">

      <section
        className="login-card"
        aria-labelledby="login-title"
      >

        {/* IDENTIDAD VISUAL */}

        <div className="login-left">

          <img
            src={logoFocarela}
            alt="Logo de Focarela Pizza's"
            className="logo-imagen"
          />

          <div className="login-brand-info">

            <h2>Bienvenido a FOCARELA</h2>

            <p>
              Sistema de gestión de pedidos,
              ventas y operaciones.
            </p>

          </div>

          <span className="login-brand-footer">
            PANEL DE ACCESO AL PERSONAL
          </span>

        </div>

        {/* FORMULARIO */}

        <form
          className="login-right"
          onSubmit={handleLogin}
          aria-busy={cargando}
          noValidate
        >

          <p className="login-eyebrow">
            PANEL DE GESTIÓN
          </p>

          <h1
            id="login-title"
            className="login-titulo"
          >
            Iniciar sesión
          </h1>

          <p className="login-subtitulo">
            Ingresa tus credenciales para acceder
            al sistema.
          </p>

          {/* AVISOS DE SESIÓN */}

          {aviso && (
            <div
              className="login-info"
              role="status"
            >
              <span
                className="login-message-icon"
                aria-hidden="true"
              >
                i
              </span>

              <span>{aviso}</span>
            </div>
          )}

          {/* CORREO ELECTRÓNICO */}

          <div className="login-field">

            <label htmlFor="login-email">
              Correo electrónico
            </label>

            <Input
              ref={correoRef}
              id="login-email"
              name="correo"
              type="email"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nombre@focarela.com"
              value={correo}
              onChange={cambiarCorreo}
              disabled={cargando}
              maxLength={150}
              className={
                errores.correo
                  ? 'login-input-invalid'
                  : ''
              }
              aria-invalid={Boolean(errores.correo)}
              aria-describedby={
                errores.correo
                  ? 'login-email-error'
                  : undefined
              }
              required
            />

            {errores.correo && (
              <small
                id="login-email-error"
                className="login-field-error"
                role="alert"
              >
                {errores.correo}
              </small>
            )}

          </div>

          {/* CONTRASEÑA */}

          <div className="login-field">

            <label htmlFor="login-password">
              Contraseña
            </label>

            <div
              className={`login-password-wrap ${
                errores.password
                  ? 'login-password-invalid'
                  : ''
              }`}
            >

              <Input
                ref={passwordRef}
                id="login-password"
                name="password"
                type={
                  mostrarPassword
                    ? 'text'
                    : 'password'
                }
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={cambiarPassword}
                disabled={cargando}
                maxLength={128}
                aria-invalid={
                  Boolean(errores.password)
                }
                aria-describedby={
                  errores.password
                    ? 'login-password-error'
                    : undefined
                }
                required
              />

              <button
                type="button"
                className="login-password-toggle"
                onClick={() =>
                  setMostrarPassword(
                    anterior => !anterior
                  )
                }
                disabled={cargando}
                aria-controls="login-password"
                aria-label={
                  mostrarPassword
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
                title={
                  mostrarPassword
                    ? 'Ocultar contraseña'
                    : 'Mostrar contraseña'
                }
              >

                <IconoPassword
                  visible={mostrarPassword}
                />

              </button>

            </div>

            {errores.password && (
              <small
                id="login-password-error"
                className="login-field-error"
                role="alert"
              >
                {errores.password}
              </small>
            )}

          </div>

          {/* ERRORES DE AUTENTICACIÓN */}

          {error && (
            <div
              className="login-error"
              role="alert"
            >
              <span
                className="login-message-icon"
                aria-hidden="true"
              >
                !
              </span>

              <div>
                <strong>
                  No se pudo acceder
                </strong>

                <p>{error}</p>
              </div>
            </div>
          )}

          {/* BOTÓN DE ACCESO */}

          <button
            className="login-button"
            type="submit"
            disabled={cargando}
          >

            {cargando && (
              <span
                className="login-spinner"
                aria-hidden="true"
              />
            )}

            {cargando
              ? 'Verificando credenciales...'
              : 'Ingresar al sistema'}

            {!cargando && (
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            )}

          </button>

          <div
            className="login-loading-message"
            role="status"
          >
            {cargando
              ? 'Consultando el servidor de autenticación.'
              : ''}
          </div>

          {/* AYUDA DE ACCESO */}

          <details className="login-help">

            <summary>
              ¿Necesitas ayuda para acceder?
            </summary>

            <div>

              <p>
                Verifica que tu correo y contraseña
                sean correctos.
              </p>

              <p>
                Si olvidaste tu contraseña o tu cuenta
                está desactivada, comunícate con el
                administrador de FOCARELA.
              </p>

            </div>

          </details>

          {/* PIE DEL FORMULARIO */}

          <footer className="login-footer">

            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="10"
                width="14"
                height="11"
                rx="2"
              />

              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>

            <span>
              FOCARELA · Acceso autorizado
            </span>

          </footer>

        </form>

      </section>

    </main>
  );
}

export default Login;
