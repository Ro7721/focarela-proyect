import { createResource } from '../createResource';
import api from '../api';

const recurso = createResource('/usuario');

export async function login(correo, password) {
  const { data } = await api.post('/usuario/login', { correo, password });
  return data;
}

export const listarUsuarios = recurso.listar;
export const buscarUsuarioPorId = recurso.buscarPorId;

// usuario: { nombre, apellido, correo, password, rol, estado }
export const crearUsuario = recurso.crear;
export const actualizarUsuario = recurso.actualizar;
export const eliminarUsuario = recurso.eliminar;
