import { createResource } from '../createResource';

const recurso = createResource('/cliente');

export const listarClientes = recurso.listar;
export const buscarClientePorId = recurso.buscarPorId;
export const buscarClientesPorNombre = recurso.buscarPorNombre;

// cliente: { nombre, telefono, correo, direccion }
export const crearCliente = recurso.crear;
export const actualizarCliente = recurso.actualizar;
export const eliminarCliente = recurso.eliminar;
