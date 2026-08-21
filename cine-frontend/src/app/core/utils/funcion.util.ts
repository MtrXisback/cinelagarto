/** Función reservable solo si su horario es estrictamente futuro. */
export function esFuncionReservable(fechaHora: string, ahora = Date.now()): boolean {
  const momento = new Date(fechaHora).getTime();
  return Number.isFinite(momento) && momento > ahora;
}