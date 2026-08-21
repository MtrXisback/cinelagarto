import { ChangeDetectorRef } from '@angular/core';
import { finalize, MonoTypeOperatorFunction } from 'rxjs';

/** Fuerza actualización de la vista tras callbacks async (HTTP, timers, etc.) */
export function refrescarVista(cdr: ChangeDetectorRef): void {
  cdr.markForCheck();
  cdr.detectChanges();
}

/** Operador RxJS: refresca la vista al completar o fallar la petición */
export function alFinalizarRefresco<T>(cdr: ChangeDetectorRef): MonoTypeOperatorFunction<T> {
  return finalize(() => refrescarVista(cdr));
}