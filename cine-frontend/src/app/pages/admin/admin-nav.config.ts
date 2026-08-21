export type RolApp = 'ADMIN' | 'CLIENTE';

export interface AdminNavItem {
  label: string;
  ruta: string;
  exact?: boolean;
  roles: RolApp[];
}

/** Secciones del panel — solo ADMIN accede al panel; CLIENTE usa el sitio público */
export const ADMIN_NAV: AdminNavItem[] = [
  { label: 'Dashboard', ruta: '/admin/dashboard', exact: true, roles: ['ADMIN'] },
  { label: 'Películas', ruta: '/admin/peliculas', roles: ['ADMIN'] },
  { label: 'Carrusel', ruta: '/admin/destacados', roles: ['ADMIN'] },
  { label: 'Infraestructura', ruta: '/admin/infraestructura', roles: ['ADMIN'] },
  { label: 'Funciones', ruta: '/admin/funciones', roles: ['ADMIN'] },
  { label: 'Reservas', ruta: '/admin/reservas', roles: ['ADMIN'] },
  { label: 'Control acceso', ruta: '/admin/control-acceso', roles: ['ADMIN'] }
];

export function navItemsParaRol(rol: string | undefined): AdminNavItem[] {
  const rolNormalizado = (rol ?? 'CLIENTE') as RolApp;
  return ADMIN_NAV.filter((item) => item.roles.includes(rolNormalizado));
}