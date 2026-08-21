/** Valida que la ruta de retorno sea interna y permitida para el rol */
export function returnUrlPermitida(url: string | null | undefined, rol: string): string | null {
  if (!url?.trim()) return null;

  const destino = url.trim();
  if (!destino.startsWith('/') || destino.startsWith('//')) return null;

  const path = destino.split('?')[0].split('#')[0];
  if (path === '/login' || path === '/registro') return null;

  if (rol === 'ADMIN') {
    return path.startsWith('/admin') || path.startsWith('/funciones/') || path.startsWith('/mis-reservas')
      ? destino
      : null;
  }

  return path.startsWith('/admin') ? null : destino;
}

export function esFlujoReserva(url: string | null | undefined): boolean {
  return (
    (!!url?.includes('/funciones/') && url.includes('/asientos')) ||
    !!url?.startsWith('/checkout/')
  );
}