import React, { useEffect, useState } from 'react';
import './Usuarios.css';
import { listarUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario } from '../../api/usuario/apiusuario';
import { useAuth } from '../../context/AuthContext';

const vacio = { nombre: '', apellido: '', correo: '', password: '', rol: 'CAJERO', estado: true };
const errorServidor = result => result?.type === 'error' ? result.listMessage?.join(' ') || 'La operación no fue aceptada.' : '';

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
    if (!limpio.nombre || !limpio.apellido || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio.correo) || (!editando && limpio.password.length < 10)) {
      setError('Completa los datos. La contraseña inicial debe tener al menos 10 caracteres.'); return;
    }
    setGuardando(true);
    try {
      const payload = { ...limpio, ...(editando && !limpio.password ? { password: null } : {}) };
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
    <header className="page-heading"><div><p className="eyebrow">ADMINISTRACIÓN</p><h1>Usuarios y permisos</h1><p>Administra las cuentas que tienen acceso al sistema.</p></div><button className="agregar-usuario-btn" type="button" onClick={nuevo}>+ Nuevo usuario</button></header>
    {error && <p className="form-alert" role="alert">{error}</p>}{aviso && <p className="form-success" role="status">{aviso}</p>}
    <section className="usuarios-card"><div className="table-scroll"><table className="usuarios-table"><thead><tr><th>Correo</th><th>Nombre</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      {cargando ? <tr><td colSpan="5">Cargando usuarios…</td></tr> : usuarios.length === 0 ? <tr><td colSpan="5">No hay usuarios registrados.</td></tr> : usuarios.map(u => <tr key={u.idUsuario}><td>{u.correo}</td><td>{u.nombre} {u.apellido}</td><td>{String(u.rol || '').toUpperCase()}</td><td>{u.estado ? 'Activo' : 'Inactivo'}</td><td><button type="button" onClick={() => editar(u)}>Editar</button> <button type="button" onClick={() => cambiarEstado(u)}>{u.estado ? 'Desactivar' : 'Activar'}</button> <button type="button" onClick={() => eliminar(u)}>Eliminar</button></td></tr>)}</tbody></table></div></section>
    {abierto && <div className="modal-overlay" role="presentation"><form className="modal-card user-form" onSubmit={guardar} noValidate><div className="modal-title"><div><h2>{editando ? 'Editar usuario' : 'Crear usuario'}</h2><p>Los permisos de acceso se aplican también en el backend.</p></div><button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)}>×</button></div>
      <label>Nombre<input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={100} required /></label>
      <label>Apellido<input value={form.apellido} onChange={e => setForm({ ...form, apellido: e.target.value })} maxLength={100} required /></label>
      <label>Correo<input type="email" autoComplete="email" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} maxLength={150} required /></label>
      <label>{editando ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}<input type="password" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} minLength={10} maxLength={128} required={!editando} /></label>
      <label>Rol<select value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value })}><option value="ADMIN">Administrador</option><option value="CAJERO">Cajero</option><option value="COCINA">Cocina</option></select></label>
      {editando && <label className="user-active"><input type="checkbox" checked={form.estado} onChange={e => setForm({ ...form, estado: e.target.checked })} /> Cuenta activa</label>}
      {error && <p role="alert" className="form-alert">{error}</p>}<div className="form-actions"><button type="button" onClick={() => setAbierto(false)}>Cancelar</button><button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button></div>
    </form></div>}
  </main>;
}
export default Usuarios;
