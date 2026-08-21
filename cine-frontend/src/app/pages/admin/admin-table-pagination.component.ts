import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-admin-table-pagination',
  standalone: true,
  template: `
    <nav
      class="table-pagination"
      [class.table-pagination--top]="posicion === 'top'"
      [class.table-pagination--bottom]="posicion === 'bottom'"
      aria-label="Paginación de tabla">
      <div class="table-pagination__info">
        <span class="table-pagination__range">
          Mostrando <strong>{{ rangoInicio }}–{{ rangoFin }}</strong> de <strong>{{ total }}</strong>
        </span>
        @if (etiqueta) {
          <span class="table-pagination__label">{{ etiqueta }}</span>
        }
      </div>

      <div class="table-pagination__controls">
        <button
          type="button"
          class="table-pagination__btn table-pagination__btn--icon"
          (click)="anterior.emit()"
          [disabled]="paginaActual <= 1"
          aria-label="Página anterior">
          ‹
        </button>

        <span class="table-pagination__page" aria-live="polite">
          <strong>{{ paginaActual }}</strong> / {{ totalPaginas }}
        </span>

        <button
          type="button"
          class="table-pagination__btn table-pagination__btn--icon"
          (click)="siguiente.emit()"
          [disabled]="paginaActual >= totalPaginas"
          aria-label="Página siguiente">
          ›
        </button>
      </div>
    </nav>
  `,
  styleUrl: './admin-table-pagination.component.scss'
})
export class AdminTablePaginationComponent {
  @Input() posicion: 'top' | 'bottom' = 'top';
  @Input({ required: true }) paginaActual!: number;
  @Input({ required: true }) totalPaginas!: number;
  @Input({ required: true }) rangoInicio!: number;
  @Input({ required: true }) rangoFin!: number;
  @Input({ required: true }) total!: number;
  @Input() etiqueta = '';

  @Output() anterior = new EventEmitter<void>();
  @Output() siguiente = new EventEmitter<void>();
}