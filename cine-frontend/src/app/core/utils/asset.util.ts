/** Ruta absoluta desde la raíz del sitio — evita 404 al recargar rutas como /cartelera */
export function assetUrl(ruta: string): string {
  if (!ruta) return ruta;
  if (ruta.startsWith('http://') || ruta.startsWith('https://') || ruta.startsWith('/')) {
    return ruta;
  }
  return `/${ruta.replace(/^\/+/, '')}`;
}