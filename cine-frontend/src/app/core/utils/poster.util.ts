import { Pelicula } from '../../models';
import { assetUrl } from './asset.util';

const POSTERS_DEFECTO = [
  '/assets/posters/poster-1.svg',
  '/assets/posters/poster-2.svg',
  '/assets/posters/poster-3.svg',
  '/assets/posters/poster-4.svg',
  '/assets/posters/poster-5.svg',
  '/assets/posters/poster-6.svg'
];

export function resolverUrlPoster(pelicula: Pick<Pelicula, 'urlImagen' | 'idPeli' | 'nombrePeli'>): string {
  const personalizada = pelicula.urlImagen?.trim();
  if (personalizada) {
    return assetUrl(personalizada);
  }

  const indice = ((pelicula.idPeli ?? pelicula.nombrePeli?.length ?? 1) - 1) % POSTERS_DEFECTO.length;
  return POSTERS_DEFECTO[indice];
}

export function inicialPelicula(nombre?: string): string {
  if (!nombre?.trim()) {
    return '★';
  }
  return nombre.trim().charAt(0).toUpperCase();
}