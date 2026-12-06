import {
  ROUTES,
  getPagesForRole,
  normalizeRole,
  pathForPage,
  resolveRoute,
} from './navigation';
import { validateCheckout } from '../utils/validation';

describe('navegación por rol', () => {
  test('normaliza el rol heredado ADMINISTRADOR a ADMIN', () => {
    expect(normalizeRole('ADMINISTRADOR')).toBe('ADMIN');
    expect(normalizeRole('ROLE_CAJERO')).toBe('CAJERO');
    expect(normalizeRole(null)).toBe('');
  });

  test('cocina solo accede a Dashboard y Pedidos', () => {
    expect(getPagesForRole('COCINA').map(pagina => pagina.name)).toEqual([
      'Dashboard',
      'Pedidos',
    ]);
  });

  test('cajero accede a Caja, Pedidos y Comprobantes, no a Usuarios', () => {
    const paginas = getPagesForRole('CAJERO').map(pagina => pagina.name);
    expect(paginas).toEqual(expect.arrayContaining(['Dashboard', 'Pedidos', 'Caja', 'Comprobantes']));
    expect(paginas).not.toContain('Usuarios');
  });

  test('resuelve rutas conocidas y rechaza las prohibidas', () => {
    expect(resolveRoute(ROUTES.HOME, 'ADMIN')).toEqual({ type: 'home' });
    expect(resolveRoute(ROUTES.LOGIN, 'ADMIN')).toEqual({ type: 'login' });
    expect(resolveRoute('/admin', 'COCINA')).toEqual({ type: 'page', page: 'Dashboard' });
    expect(resolveRoute('/admin/caja/', 'CAJERO')).toEqual({ type: 'page', page: 'Caja' });
    expect(resolveRoute('/admin/caja', 'COCINA')).toEqual({ type: 'forbidden', page: 'Caja' });
    expect(resolveRoute('/ruta-inexistente', 'ADMIN')).toEqual({ type: 'unknown' });
  });

  test('cada página tiene una ruta única', () => {
    const rutas = ['Dashboard', 'Pedidos', 'Caja', 'Inventario', 'Gastos', 'Web Admin', 'Reportes', 'Comprobantes', 'Usuarios'].map(pathForPage);
    expect(new Set(rutas).size).toBe(rutas.length);
    rutas.forEach(ruta => expect(ruta.startsWith('/admin/')).toBe(true));
  });
});

describe('validación del checkout', () => {
  const base = {
    nombre: 'Ana Pérez',
    telefono: '987654321',
    correo: '',
    direccion: 'Av. Principal 123',
    tipoEntrega: 'Delivery',
  };

  test('acepta datos completos de delivery', () => {
    expect(validateCheckout(base)).toEqual({});
  });

  test('exige dirección solo para delivery', () => {
    expect(validateCheckout({ ...base, direccion: '' }).direccion).toBeDefined();
    expect(validateCheckout({ ...base, direccion: '', tipoEntrega: 'Para llevar' }).direccion).toBeUndefined();
  });

  test('rechaza teléfonos que no son celulares de 9 dígitos', () => {
    expect(validateCheckout({ ...base, telefono: '123' }).telefono).toBeDefined();
    expect(validateCheckout({ ...base, telefono: '887654321' }).telefono).toBeDefined();
  });

  test('valida el correo solo cuando se informa', () => {
    expect(validateCheckout({ ...base, correo: '' }).correo).toBeUndefined();
    expect(validateCheckout({ ...base, correo: 'no-es-correo' }).correo).toBeDefined();
  });
});
