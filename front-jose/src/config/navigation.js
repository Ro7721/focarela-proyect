/**
 * Fuente única de verdad para roles, páginas y rutas del panel.
 * Sidebar, App y cualquier guard de acceso deben usar este archivo.
 */

export const ROLE_NAMES = {
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
  COCINA: 'Personal de cocina',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/admin/login',
  ADMIN: '/admin',
};

// El orden de este objeto define el orden del menú lateral.
export const PAGES = {
  Dashboard: {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: 'home',
    roles: ['ADMIN', 'CAJERO'],
  },
  Pedidos: {
    label: 'Pedidos',
    path: '/admin/pedidos',
    icon: 'coffee',
    roles: ['ADMIN', 'CAJERO'],
  },
  Cocina: {
    label: 'Cocina',
    path: '/admin/cocina',
    icon: 'coffee',
    roles: ['COCINA'],
  },
  Caja: {
    label: 'Caja',
    path: '/admin/caja',
    icon: 'box',
    roles: ['ADMIN', 'CAJERO'],
  },
  Inventario: {
    label: 'Inventario',
    path: '/admin/inventario',
    icon: 'chart',
    roles: ['ADMIN'],
  },
  Gastos: {
    label: 'Gastos',
    path: '/admin/gastos',
    icon: 'user',
    roles: ['ADMIN'],
  },
  'Web Admin': {
    label: 'Web Admin',
    path: '/admin/web',
    icon: 'box',
    roles: ['ADMIN'],
  },
  Reportes: {
    label: 'Reportes',
    path: '/admin/reportes',
    icon: 'chart',
    roles: ['ADMIN'],
  },
  Comprobantes: {
    label: 'Comprobantes',
    path: '/admin/comprobantes',
    icon: 'receipt',
    roles: ['ADMIN', 'CAJERO'],
  },
  Usuarios: {
    label: 'Usuarios',
    path: '/admin/usuarios',
    icon: 'user',
    roles: ['ADMIN'],
  },
};

export const PAGE_BY_PATH = Object.fromEntries(
  Object.entries(PAGES).map(([name, page]) => [page.path, name])
);

export function normalizeRole(role) {
  return String(role ?? '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '')
    .replace('ADMINISTRADOR', 'ADMIN');
}

export function getRoleName(role) {
  return ROLE_NAMES[normalizeRole(role)] || 'Sin rol';
}

export function getPagesForRole(role) {
  const normalized = normalizeRole(role);
  return Object.entries(PAGES)
    .filter(([, page]) => page.roles.includes(normalized))
    .map(([name, page]) => ({ name, ...page }));
}

export function canAccessPage(pageName, role) {
  const page = PAGES[pageName];
  return Boolean(page && page.roles.includes(normalizeRole(role)));
}

export function pathForPage(pageName) {
  return PAGES[pageName]?.path || ROUTES.ADMIN;
}

/**
 * Traduce una ruta hash a un tipo de pantalla.
 * type: home | login | page | forbidden | unknown
 */
export function resolveRoute(path, role) {
  const clean = String(path || ROUTES.HOME).split('?')[0];
  const normalized = clean.length > 1 ? clean.replace(/\/+$/, '') : clean;

  if (normalized === ROUTES.HOME) return { type: 'home' };
  if (normalized === ROUTES.LOGIN) return { type: 'login' };

  if (normalized === ROUTES.ADMIN) {
    const first = getPagesForRole(role)[0];
    return { type: 'page', page: first?.name || 'Dashboard' };
  }

  const pageName = PAGE_BY_PATH[normalized];
  if (!pageName) return { type: 'unknown' };
  if (!canAccessPage(pageName, role)) return { type: 'forbidden', page: pageName };
  return { type: 'page', page: pageName };
}
