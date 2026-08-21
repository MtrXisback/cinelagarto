import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PeliculaService } from '../../core/services/pelicula.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { Pelicula } from '../../models';
import { PeliculaPosterComponent } from '../../shared/pelicula-poster/pelicula-poster.component';

const MAX_DESTACADAS = 10;

@Component({
  selector: 'app-admin-destacados',
  standalone: true,
  imports: [FormsModule, PeliculaPosterComponent],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Cartelera pública</span>
        <h1>Carrusel destacado</h1>
        <p>Elige hasta {{ MAX }} películas y su orden para la sección «Selección destacada».</p>
      </div>

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="admin-toolbar">
        <span class="badge">{{ seleccionadas.length }} / {{ MAX }} en carrusel</span>
        <div class="toolbar-actions">
          <button type="button" class="btn-admin-ghost" (click)="restablecer()" [disabled]="guardando || cargando">
            Restablecer cambios
          </button>
          <button type="button" class="btn-admin-primary" (click)="guardar()" [disabled]="guardando || cargando || !cambiosPendientes">
            {{ guardando ? 'Guardando...' : 'Publicar carrusel' }}
          </button>
        </div>
      </div>

      @if (cargando) {
        <div class="loading-state"><div class="spinner"></div></div>
      } @else {
        <div class="destacados-layout">
          <section class="destacados-panel admin-card">
            <div class="destacados-panel__head">
              <h3>Catálogo</h3>
              <input
                type="search"
                class="destacados-search"
                [(ngModel)]="filtro"
                placeholder="Buscar por título o categoría..." />
            </div>
            <ul class="destacados-catalogo">
              @for (p of catalogoFiltrado; track p.idPeli) {
                <li class="destacados-catalogo__item">
                  <div class="admin-poster-cell">
                    <app-pelicula-poster [pelicula]="p" variante="thumb" />
                  </div>
                  <div class="destacados-catalogo__info">
                    <strong>{{ p.nombrePeli }}</strong>
                    <span>{{ p.anio }} · {{ p.categoria }}</span>
                  </div>
                  <button
                    type="button"
                    class="btn-icon edit"
                    (click)="agregar(p)"
                    [disabled]="estaSeleccionada(p) || seleccionadas.length >= MAX">
                    {{ estaSeleccionada(p) ? 'En carrusel' : 'Agregar' }}
                  </button>
                </li>
              } @empty {
                <li class="destacados-empty">No hay coincidencias con tu búsqueda.</li>
              }
            </ul>
          </section>

          <section class="destacados-panel admin-card destacados-panel--selected">
            <h3>Orden del carrusel</h3>
            <p class="destacados-hint">La primera posición aparece primero en la cartelera pública.</p>
            @if (seleccionadas.length === 0) {
              <div class="destacados-empty">Aún no hay títulos seleccionados.</div>
            } @else {
              <ol class="destacados-orden">
                @for (p of seleccionadas; track p.idPeli; let i = $index) {
                  <li class="destacados-orden__item">
                    <span class="destacados-orden__pos">{{ i + 1 }}</span>
                    <div class="admin-poster-cell">
                      <app-pelicula-poster [pelicula]="p" variante="thumb" />
                    </div>
                    <div class="destacados-orden__info">
                      <strong>{{ p.nombrePeli }}</strong>
                      <span>{{ p.anio }}</span>
                    </div>
                    <div class="destacados-orden__actions">
                      <button type="button" class="btn-icon edit" (click)="mover(i, -1)" [disabled]="i === 0">↑</button>
                      <button type="button" class="btn-icon edit" (click)="mover(i, 1)" [disabled]="i === seleccionadas.length - 1">↓</button>
                      <button type="button" class="btn-icon delete" (click)="quitar(i)">Quitar</button>
                    </div>
                  </li>
                }
              </ol>
            }
          </section>
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminDestacadosComponent implements OnInit {
  readonly MAX = MAX_DESTACADAS;

  private readonly peliculaService = inject(PeliculaService);
  private readonly cdr = inject(ChangeDetectorRef);

  peliculas: Pelicula[] = [];
  seleccionadas: Pelicula[] = [];
  seleccionInicial: number[] = [];
  filtro = '';
  cargando = true;
  guardando = false;
  mensaje = '';
  error = '';

  get catalogoFiltrado(): Pelicula[] {
    const q = this.filtro.trim().toLowerCase();
    if (!q) return this.peliculas;
    return this.peliculas.filter(
      (p) =>
        p.nombrePeli.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        (p.anio ?? '').includes(q)
    );
  }

  get cambiosPendientes(): boolean {
    return this.idsSeleccionados().join(',') !== this.seleccionInicial.join(',');
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensaje = '';
    this.error = '';
    refrescarVista(this.cdr);

    this.peliculaService.listar().subscribe({
      next: (data) => {
        this.peliculas = [...data].sort((a, b) => a.nombrePeli.localeCompare(b.nombrePeli));
        this.seleccionadas = data
          .filter((p) => p.destacada)
          .sort((a, b) => (a.ordenDestacado ?? 0) - (b.ordenDestacado ?? 0));
        this.seleccionInicial = this.idsSeleccionados();
        this.cargando = false;
        refrescarVista(this.cdr);
      },
      error: () => {
        this.error = 'No se pudo cargar el catálogo';
        this.cargando = false;
        refrescarVista(this.cdr);
      }
    });
  }

  estaSeleccionada(p: Pelicula): boolean {
    return this.seleccionadas.some((item) => item.idPeli === p.idPeli);
  }

  agregar(p: Pelicula): void {
    if (this.estaSeleccionada(p) || this.seleccionadas.length >= MAX_DESTACADAS) return;
    this.seleccionadas = [...this.seleccionadas, p];
    refrescarVista(this.cdr);
  }

  quitar(indice: number): void {
    this.seleccionadas = this.seleccionadas.filter((_, i) => i !== indice);
    refrescarVista(this.cdr);
  }

  mover(indice: number, delta: number): void {
    const destino = indice + delta;
    if (destino < 0 || destino >= this.seleccionadas.length) return;
    const copia = [...this.seleccionadas];
    [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
    this.seleccionadas = copia;
    refrescarVista(this.cdr);
  }

  restablecer(): void {
    this.seleccionadas = this.peliculas
      .filter((p) => this.seleccionInicial.includes(p.idPeli!))
      .sort(
        (a, b) =>
          this.seleccionInicial.indexOf(a.idPeli!) - this.seleccionInicial.indexOf(b.idPeli!)
      );
    refrescarVista(this.cdr);
  }

  guardar(): void {
    const ids = this.idsSeleccionados();
    this.guardando = true;
    this.mensaje = '';
    this.error = '';
    refrescarVista(this.cdr);

    this.peliculaService.guardarDestacadas(ids).subscribe({
      next: (data) => {
        this.seleccionadas = data;
        this.seleccionInicial = this.idsSeleccionados();
        this.peliculas = this.peliculas.map((p) => {
          const actualizada = data.find((d) => d.idPeli === p.idPeli);
          return actualizada ?? { ...p, destacada: false, ordenDestacado: undefined };
        });
        this.guardando = false;
        this.mensaje = 'Carrusel publicado en la cartelera';
        refrescarVista(this.cdr);
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'No se pudo guardar la selección';
        refrescarVista(this.cdr);
      }
    });
  }

  private idsSeleccionados(): number[] {
    return this.seleccionadas.map((p) => p.idPeli!).filter((id) => id != null);
  }
}