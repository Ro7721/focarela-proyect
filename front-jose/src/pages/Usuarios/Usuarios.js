import React, { useEffect, useState } from 'react';
import './Usuarios.css';
import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario
} from '../../api/usuario/apiusuario';

const accesoPorRol = {
  Administrador: 'Todo',
  ADMIN: 'Todo',
  Cajero: 'Pedidos y Caja',
  CAJERO: 'Pedidos y Caja',
  Cocina: 'Ver pedidos',
  COCINA: 'Ver pedidos',
};

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargar = async () => {
    setCargando(true);
    try {
      const data = await listarUsuarios();
      setUsuarios(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error cargando usuarios:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const agregarUsuario = async () => {
    const nombre = prompt('Nombre completo (ej: Juan Pérez):');
    if (!nombre) return;
    const correo = prompt('Correo de acceso (ej: cajero@focarela.com):');
    if (!correo) return;
    const password = prompt('Contraseña:', '123456');
    if (!password) return;
    const rol = prompt('Rol (Administrador, Cajero, Cocina):', 'Cajero');
    if (!rol) return;

    try {
      await crearUsuario({
        nombre: nombre.split(' ')[0] || nombre,
        apellido: nombre.split(' ').slice(1).join(' ') || 'Focarela',
        correo: correo.includes('@') ? correo : `${correo}@focarela.com`,
        password,
        rol: rol.toUpperCase(),
        estado: true,
      });
      alert('Usuario creado exitosamente.');
      cargar();
    } catch (e) {
      alert('Error al crear usuario: ' + e.message);
    }
  };

  const toggleEstado = async (u) => {
    const nuevoEstado = !u.estado;
    try {
      await actualizarUsuario(u.idUsuario, {
        nombre: u.nombre,
        apellido: u.apellido,
        correo: u.correo,
        password: u.password || '123456',
        rol: u.rol,
        estado: nuevoEstado,
      });
      cargar();
    } catch (e) {
      alert('Error al actualizar estado del usuario: ' + e.message);
    }
  };

  const handleEliminar = async (idUsuario) => {
    if (!window.confirm('¿Seguro que deseas eliminar este usuario?')) return;
    try {
      await eliminarUsuario(idUsuario);
      alert('Usuario eliminado.');
      cargar();
    } catch (e) {
      alert('Error al eliminar usuario: ' + e.message);
    }
  };

  const rolClase = (rol = '') => {
    const r = rol.toUpperCase();
    if (r.includes('ADMIN')) return 'rol-admin';
    if (r.includes('CAJ')) return 'rol-cajero';
    return 'rol-cocina';
  };

  return (
    <div className="usuarios-page">
      <div className="usuarios-header">
        <h1>Usuarios y Permisos</h1>
      </div>

      <section className="usuarios-card">
        <div className="usuarios-top">
          <h3>Gestión de Usuarios y Roles</h3>
          <button className="agregar-usuario-btn" onClick={agregarUsuario}>
            + Agregar Usuario
          </button>
        </div>

        {cargando ? (
          <p style={{ padding: '20px', textAlign: 'center' }}>Cargando usuarios...</p>
        ) : (
          <table className="usuarios-table">
            <thead>
              <tr>
                <th>USUARIO / CORREO</th>
                <th>NOMBRE</th>
                <th>ROL</th>
                <th>ACCESO</th>
                <th>ESTADO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '20px', color: '#888' }}>
                    No hay usuarios registrados.
                  </td>
                </tr>
              ) : (
                usuarios.map(u => (
                  <tr key={u.idUsuario}>
                    <td className="usuario-cell">{u.correo}</td>
                    <td>{u.nombre} {u.apellido || ''}</td>
                    <td><span className={`rol-pill ${rolClase(u.rol)}`}>{u.rol}</span></td>
                    <td>{accesoPorRol[u.rol] || 'Personalizado'}</td>
                    <td>
                      <span
                        className={`estado-pill ${u.estado ? 'activo' : 'inactivo'}`}
                        onClick={() => toggleEstado(u)}
                        style={{ cursor: 'pointer' }}
                        title="Haz clic para cambiar estado"
                      >
                        {u.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => handleEliminar(u.idUsuario)}
                        style={{ background: 'none', border: 'none', color: '#c53030', cursor: 'pointer', fontWeight: 'bold' }}
                        title="Eliminar usuario"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        <p className="usuarios-nota">
          • Administrador: acceso total &nbsp;•&nbsp; Cajero: pedidos y caja &nbsp;•&nbsp; Cocina: comandas y pedidos
        </p>
      </section>
    </div>
  );
}

export default Usuarios;