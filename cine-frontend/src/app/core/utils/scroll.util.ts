export interface ScrollSuaveOpciones {
  offset?: number;
  duration?: number;
}

export interface ScrollOpciones {
  offset?: number;
  behavior?: ScrollBehavior;
}

export const CATALOGO_SCROLL_OFFSET = 88;

/** Desplazamiento inmediato — ideal para paneles administrativos */
export function scrollA(elemento: HTMLElement, opciones: ScrollOpciones = {}): void {
  const offset = opciones.offset ?? 16;
  const behavior = opciones.behavior ?? 'auto';
  const top = elemento.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top, behavior });
}

/** Desplaza al inicio de la página (top) */
export function irAlInicio(): void {
  const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
  window.scrollTo({ top: 0, behavior });
}

/** Desplaza al bloque #catalogo de la cartelera */
export function irAlCatalogo(opciones: ScrollSuaveOpciones = {}): boolean {
  const seccion = document.getElementById('catalogo');
  if (!seccion) return false;
  scrollSuaveA(seccion, {
    offset: CATALOGO_SCROLL_OFFSET,
    duration: 650,
    ...opciones
  });
  return true;
}

/**
 * Scroll suave con velocidad uniforme — responde al instante al click,
 * sin la pausa inicial del ease-in-out cúbico.
 */
export function scrollSuaveA(elemento: HTMLElement, opciones: ScrollSuaveOpciones = {}): void {
  const offset = opciones.offset ?? 80;
  const duration = opciones.duration ?? 650;

  const destino = elemento.getBoundingClientRect().top + window.scrollY - offset;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: destino, behavior: 'auto' });
    return;
  }

  const inicio = window.scrollY;
  const distancia = destino - inicio;

  if (Math.abs(distancia) < 2) {
    return;
  }

  let tiempoInicio: number | null = null;

  const animar = (timestamp: number): void => {
    tiempoInicio ??= timestamp;
    const progreso = Math.min((timestamp - tiempoInicio) / duration, 1);
    window.scrollTo(0, inicio + distancia * progreso);
    if (progreso < 1) {
      requestAnimationFrame(animar);
    }
  };

  requestAnimationFrame(animar);
}