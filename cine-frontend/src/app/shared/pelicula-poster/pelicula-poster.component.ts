import { ChangeDetectorRef, Component, inject, Input, OnChanges } from '@angular/core';
import { resolverUrlPoster, inicialPelicula } from '../../core/utils/poster.util';
import { Pelicula } from '../../models';
import { refrescarVista } from '../../core/utils/cdr.util';

@Component({
  selector: 'app-pelicula-poster',
  standalone: true,
  template: `
    <div
      class="poster group"
      [class.poster--fill]="variante === 'card' || variante === 'hero'"
      [class.poster--thumb]="variante === 'thumb'"
      [class.poster--preview]="variante === 'preview'">
      @if (mostrarImagen) {
        <img
          class="poster__img"
          [src]="urlActual"
          [alt]="'Póster de ' + nombre"
          loading="lazy"
          (error)="onErrorImagen()" />
      } @else {
        <div
          class="poster__fallback"
          [class.poster__fallback--card]="variante === 'card'"
          [class.poster__fallback--hero]="variante === 'hero'"
          [class.poster__fallback--thumb]="variante === 'thumb'"
          [class.poster__fallback--preview]="variante === 'preview'">
          <span>{{ inicial }}</span>
        </div>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './pelicula-poster.component.scss'
})
export class PeliculaPosterComponent implements OnChanges {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) pelicula!: Pick<Pelicula, 'urlImagen' | 'idPeli' | 'nombrePeli'>;
  @Input() variante: 'card' | 'hero' | 'thumb' | 'preview' = 'card';

  urlActual = '';
  mostrarImagen = true;
  nombre = '';
  inicial = '★';

  ngOnChanges(): void {
    this.nombre = this.pelicula.nombrePeli ?? 'Película';
    this.inicial = inicialPelicula(this.pelicula.nombrePeli);
    this.urlActual = resolverUrlPoster(this.pelicula);
    this.mostrarImagen = true;
    refrescarVista(this.cdr);
  }

  onErrorImagen(): void {
    this.mostrarImagen = false;
    refrescarVista(this.cdr);
  }
}