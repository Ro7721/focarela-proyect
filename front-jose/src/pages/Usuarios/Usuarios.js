import React, { useEffect, useState } from 'react';
import './Usuarios.css';
import { listarUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario } from '../../api/usuario/apiusuario';
import { useAuth } from '../../context/AuthContext';

const vacio = { nombre: '', apellido: '', correo: '', password: '', rol: 'CAJERO', estado: true };
const errorServidor = result =>
  result?.type === 'error' && !result?.idUsuario
    ? result.listMessage?.join(' ') || 'La operación no fue aceptada.'
    : '';

function Usuarios() {
  const { usuario: actual } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [form, setForm] = useState(vacio);
  const [editando, setEditando] = useState(null);
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  async function cargar() {
    setCargando(true); setError('');
    try { const data = await listarUsuarios(); setUsuarios(Array.isArray(data) ? data : []); }
    catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }
  useEffect(() => { cargar(); }, []);

  function nuevo() { setEditando(null); setForm(vacio); setError(''); setAbierto(true); }
  function editar(u) { setEditando(u); setForm({ nombre: u.nombre || '', apellido: u.apellido || '', correo: u.correo || '', password: '', rol: String(u.rol || 'CAJERO').toUpperCase().replace('ADMINISTRADOR', 'ADMIN'), estado: Boolean(u.estado) }); setError(''); setAbierto(true); }

  async function guardar(event) {
    event.preventDefault(); setError('');
    const limpio = { ...form, nombre: form.nombre.trim(), apellido: form.apellido.trim(), correo: form.correo.trim().toLowerCase() };
    if (!limpio.nombre || !limpio.apellido || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio.correo) || (!editando && !limpio.password)) {
      setError('Completa los datos. Ingresa un correo válido y una contraseña inicial.'); return;
    }
    setGuardando(true);
    try {
      const payload = {
        ...limpio,
        estado: editando ? limpio.estado : true,
        ...(editando && !limpio.password ? { password: null } : {}),
      };
      const result = editando ? await actualizarUsuario(editando.idUsuario, payload) : await crearUsuario(payload);
      if (!result?.idUsuario) throw new Error(result?.listMessage?.join(' ') || 'El servidor no confirmó el usuario.');
      const mensaje = errorServidor(result); if (mensaje) throw new Error(mensaje);
      setAbierto(false); setAviso(editando ? 'Usuario actualizado.' : 'Usuario creado.'); await cargar();
    } catch (e) { setError(e.message); }
    finally { setGuardando(false); }
  }

  async function cambiarEstado(u) {
    try {
      const result = await actualizarUsuario(u.idUsuario, { nombre: u.nombre, apellido: u.apellido, correo: u.correo, password: null, rol: u.rol, estado: !u.estado });
      const mensaje = errorServidor(result); if (mensaje) throw new Error(mensaje);
      setAviso('Estado actualizado.'); await cargar();
    } catch (e) { setError(e.message); }
  }
  async function eliminar(u) {
    if (u.idUsuario === actual?.idUsuario) { setError('No puedes eliminar tu propia cuenta activa.'); return; }
    if (!window.confirm(`¿Eliminar el usuario ${u.correo}?`)) return;
    try { await eliminarUsuario(u.idUsuario); setAviso('Usuario eliminado.'); await cargar(); }
    catch (e) { setError(e.message); }
  }

  return <main className="usuarios-page">
  <header className="page-heading">
    <div>
      <p className="eyebrow">ADMINISTRACIÓN</p>
      <h1>Usuarios y permisos</h1>
      <p>Administra las cuentas que tienen acceso al sistema.</p>
    </div>
    <button className="btn-primary agregar-usuario-btn" type="button" onClick={nuevo}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
      </svg>
      Nuevo usuario
    </button>
  </header>

  {error && <p className="form-alert" role="alert">{error}</p>}
  {aviso && <p className="form-success" role="status">{aviso}</p>}

  <section className="usuarios-card">
    <div className="table-scroll">
      <table className="usuarios-table">
        <thead>
          <tr>
            <th>Correo</th>
            <th>Nombre</th>
            <th>Rol</th>
            <th>Estado</th>
            <th className="th-actions">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {cargando ? (
            <tr><td colSpan="5" className="table-empty">Cargando usuarios…</td></tr>
          ) : usuarios.length === 0 ? (
            <tr><td colSpan="5" className="table-empty">No hay usuarios registrados.</td></tr>
          ) : (
            usuarios.map((u) => {
              const rolKey = String(u.rol || '').toUpperCase();
              return (
                <tr key={u.idUsuario}>
                  <td className="td-correo">{u.correo}</td>
                  <td className="td-nombre">{u.nombre} {u.apellido}</td>
                  <td>
                    <span className={`badge-rol rol-${rolKey.toLowerCase()}`}>
                      {rolKey}
                    </span>
                  </td>
                  <td>
                    <span className={`badge-estado ${u.estado ? 'activo' : 'inactivo'}`}>
                      <span className="dot" />
                      {u.estado ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        type="button"
                        className="btn-action btn-edit"
                        onClick={() => editar(u)}
                        title="Editar usuario"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Editar
                      </button>

                      <button
                        type="button"
                        className={`btn-action ${u.estado ? 'btn-deactivate' : 'btn-activate'}`}
                        onClick={() => cambiarEstado(u)}
                        title={u.estado ? 'Desactivar cuenta' : 'Activar cuenta'}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                          <line x1="12" y1="2" x2="12" y2="12" />
                        </svg>
                        {u.estado ? 'Desactivar' : 'Activar'}
                      </button>

                      <button
                        type="button"
                        className="btn-action btn-delete"
                        onClick={() => eliminar(u)}
                        title="Eliminar usuario"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </section>

  {abierto && (
    <div className="modal-overlay" role="presentation">
      <form className="modal-card user-form" onSubmit={guardar} noValidate>
        <div className="modal-title">
          <div>
            <h2>{editando ? 'Editar usuario' : 'Crear usuario'}</h2>
            <p>Los permisos de acceso se aplican también en el backend.</p>
          </div>
          <button
            type="button"
            className="btn-close-modal"
            aria-label="Cerrar"
            onClick={() => setAbierto(false)}
          >
            ×
          </button>
        </div>

        <div className="form-grid">
          <label>
            Nombre
            <input
              value={form.nombre}
              onChange={e => setForm({ ...form, nombre: e.target.value })}
              maxLength={100}
              placeholder="Ej. Tito"
              required
            />
          </label>
          <label>
            Apellido
            <input
              value={form.apellido}
              onChange={e => setForm({ ...form, apellido: e.target.value })}
              maxLength={100}
              placeholder="Ej. Leon Bazan"
              required
            />
          </label>
        </div>

        <label>
          Correo
          <input
            type="email"
            autoComplete="email"
            value={form.correo}
            onChange={e => setForm({ ...form, correo: e.target.value })}
            maxLength={150}
            placeholder="usuario@pizzeria.com"
            required
          />
        </label>

        <label>
          {editando ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
          <input
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            maxLength={128}
            placeholder="••••••••"
            required={!editando}
          />
        </label>

        <label>
          Rol
          <select value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value })}>
            <option value="ADMIN">Administrador</option>
            <option value="CAJERO">Cajero</option>
            <option value="COCINA">Cocina</option>
          </select>
        </label>

        {editando && (
          <label className="user-active">
            <input
              type="checkbox"
              checked={form.estado}
              onChange={e => setForm({ ...form, estado: e.target.checked })}
            />
            <span>Cuenta activa</span>
          </label>
        )}

        {error && <p role="alert" className="form-alert">{error}</p>}

        <div className="form-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setAbierto(false)}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={guardando}
          >
            {guardando ? 'Guardando…' : 'Guardar usuario'}
          </button>
        </div>
      </form>
    </div>
  )}
</main>
}
export default Usuarios;
