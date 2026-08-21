import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { PeliculaService } from '../../core/services/pelicula.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { irAlCatalogo } from '../../core/utils/scroll.util';
import { Pelicula } from '../../models';
import { PeliculaPosterComponent } from '../../shared/pelicula-poster/pelicula-poster.component';
import { HeroVideoComponent } from '../../shared/hero-video/hero-video.component';
import { PosterCarouselComponent } from '../../shared/poster-carousel/poster-carousel.component';

@Component({
  selector: 'app-cartelera',
  standalone: true,
  imports: [RouterLink, FormsModule, PeliculaPosterComponent, HeroVideoComponent, PosterCarouselComponent],
  template: `
    <section class="hero-mubi">
      <app-hero-video
        [sources]="heroSources"
        poster="/assets/hero/hero-poster.jpg">
        <div class="hero-mubi__stage">
          <h1 class="hero-mubi__title" aria-label="Buen cine, elegido con criterio, reservado con calma">
            <span class="hero-mubi__line">Buen cine,</span>
            <span class="hero-mubi__line hero-mubi__line--soft">elegido con criterio,</span>
            <span class="hero-mubi__line hero-mubi__line--soft">reservado con calma.</span>
          </h1>

          <div class="hero-mubi__cta-block">
            <a href="#catalogo" class="hero-mubi__cta" (click)="irACartelera($event)">
              <span>Ver cartelera</span>
              <span class="hero-mubi__cta-arrow" aria-hidden="true">→</span>
            </a>
            <p class="hero-mubi__cta-note">{{ peliculas.length }} títulos en programación · Reserva en línea</p>
          </div>
        </div>
      </app-hero-video>
    </section>

    <section class="mubi-editorial">
      <p class="mubi-editorial__text">
        Una cartelera pensada para quien va con intención.<br>
        Estrenos, clásicos y rarezas que merecen sala.<br>
        Horarios claros, butacas a un clic,<br>
        sin filas de último minuto.<br>
        <span class="mubi-editorial__accent">Desde Lima, con la pausa que el buen cine merece.</span>
      </p>
    </section>

    <!-- Destacados -->
    @if (!cargando && destacados.length > 0) {
      <section id="destacados" class="section-row">
        <app-poster-carousel [peliculas]="destacados">
          <div carousel-header>
            <h2 class="section-row__title">Selección destacada</h2>
            <p class="section-row__sub">Curada desde el panel de administración.</p>
          </div>
        </app-poster-carousel>
      </section>
    }

    <!-- Catálogo -->
    <section id="catalogo" class="section-catalog">
      <div class="section-row__head section-row__head--catalog">
        <div>
          <h2 class="section-row__title">En cartelera</h2>
          <p class="section-row__sub">Explora la programación completa y elige tu función.</p>
        </div>
        @if (!cargando && !error && peliculas.length > 0) {
          <div class="catalog-search">
            <label class="catalog-search__label" for="buscar-pelicula">Buscar película</label>
            <div class="catalog-search__field">
              <input
                id="buscar-pelicula"
                type="search"
                [(ngModel)]="busqueda"
                placeholder="Título, categoría o año…"
                autocomplete="off" />
              @if (busqueda.trim()) {
                <button type="button" class="catalog-search__clear" (click)="limpiarBusqueda()">
                  Limpiar
                </button>
              }
            </div>
            @if (busqueda.trim()) {
              <p class="catalog-search__hint">
                {{ catalogoFiltrado.length }} {{ catalogoFiltrado.length === 1 ? 'resultado' : 'resultados' }}
              </p>
            }
          </div>
        }
      </div>

      @if (cargando) {
        <div class="state-box">
          <div class="state-box__spinner"></div>
          <span>Cargando cartelera…</span>
        </div>
      } @else if (error) {
        <div class="state-box state-box--error">{{ error }}</div>
      } @else if (peliculas.length === 0) {
        <div class="state-box">
          <h3>Cartelera en preparación</h3>
          <p>Pronto habrá nuevos títulos en programación.</p>
        </div>
      } @else if (catalogoFiltrado.length === 0) {
        <div class="state-box">
          <h3>Sin coincidencias</h3>
          <p>No encontramos títulos para «{{ busqueda.trim() }}». Prueba con otro nombre o categoría.</p>
          <button type="button" class="catalog-search__clear catalog-search__clear--solo" (click)="limpiarBusqueda()">
            Ver toda la cartelera
          </button>
        </div>
      } @else {
        <div class="catalog-mubi">
          @for (peli of catalogoFiltrado; track peli.idPeli) {
            <a [routerLink]="['/peliculas', peli.idPeli]" class="catalog-mubi__card">
              <div class="catalog-mubi__poster">
                <app-pelicula-poster [pelicula]="peli" variante="card" />
                @if (esChocolatada(peli)) {
                  <span class="catalog-mubi__tag">Culto</span>
                }
              </div>
              <h3>{{ peli.nombrePeli }}</h3>
              <p>{{ peli.categoria }} · {{ peli.clasificacion }}</p>
            </a>
          }
        </div>
      }
    </section>

    <!-- CTA final -->
    <section class="mubi-closing">
      <h2 class="mubi-closing__title">Tu próxima función comienza aquí.</h2>
      @if (auth.esAdmin()) {
        <a routerLink="/admin" class="hero-mubi__cta">Ir al panel admin</a>
      } @else if (auth.estaLogueado()) {
        <a routerLink="/mis-reservas" class="hero-mubi__cta">Ver mis reservas</a>
      } @else {
        <a routerLink="/registro" class="hero-mubi__cta">Crear cuenta</a>
      }
    </section>

    <footer class="mubi-footer">
      <div class="mubi-footer__grid">
        <div>
          <span class="mubi-footer__brand">Cine Lagarto</span>
          <p>Reserva en línea con la tranquilidad de llegar a tiempo.</p>
        </div>
        <div class="mubi-footer__col">
          <a routerLink="/cartelera">Cartelera</a>
          @if (auth.esAdmin()) {
            <a routerLink="/admin">Panel admin</a>
          } @else if (auth.estaLogueado()) {
            <a routerLink="/mis-reservas">Mis reservas</a>
          } @else {
            <a routerLink="/login">Ingresar</a>
            <a routerLink="/registro">Registrarse</a>
          }
        </div>
      </div>
      <p class="mubi-footer__legal">© 2026 Cine Lagarto · Lima, Perú</p>
    </footer>
  `,
  styleUrl: './cartelera.component.scss'
})
export class CarteleraComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly peliculaService = inject(PeliculaService);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly heroSources = [
    '/assets/video/hero-shot-1.mp4',
    '/assets/video/hero-shot-2.mp4',
    '/assets/video/hero-shot-3.mp4'
  ];

  peliculas: Pelicula[] = [];
  destacados: Pelicula[] = [];
  busqueda = '';
  cargando = true;
  error = '';

  /** Catálogo completo ordenado por año (más recientes primero) */
  get catalogo(): Pelicula[] {
    return [...this.peliculas].sort(
      (a, b) =>
        (b.anio ?? '').localeCompare(a.anio ?? '') ||
        a.nombrePeli.localeCompare(b.nombrePeli)
    );
  }

  get catalogoFiltrado(): Pelicula[] {
    const termino = this.busqueda.trim().toLowerCase();
    if (!termino) return this.catalogo;

    return this.catalogo.filter(
      (p) =>
        p.nombrePeli.toLowerCase().includes(termino) ||
        p.categoria?.toLowerCase().includes(termino) ||
        p.anio?.toLowerCase().includes(termino) ||
        p.clasificacion?.toLowerCase().includes(termino)
    );
  }

  limpiarBusqueda(): void {
    this.busqueda = '';
    refrescarVista(this.cdr);
  }

  esChocolatada(peli: Pelicula): boolean {
    return peli.nombrePeli?.toLowerCase().includes('chocolatada') ?? false;
  }

  irACartelera(event: Event): void {
    event.preventDefault();
    irAlCatalogo();
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);

    if (this.route.snapshot.fragment === 'catalogo') {
      requestAnimationFrame(() => irAlCatalogo());
    }

    forkJoin({
      peliculas: this.peliculaService.listar(),
      destacados: this.peliculaService.listarDestacadas().pipe(catchError(() => of([] as Pelicula[])))
    }).subscribe({
      next: ({ peliculas, destacados }) => {
        this.peliculas = peliculas;
        this.destacados = destacados.length > 0 ? destacados : this.destacadosPorDefecto(peliculas);
        this.cargando = false;
        refrescarVista(this.cdr);
      },
      error: () => {
        this.error = 'No pudimos cargar la cartelera en este momento. Intenta de nuevo en unos instantes.';
        this.cargando = false;
        refrescarVista(this.cdr);
      }
    });
  }

  private destacadosPorDefecto(peliculas: Pelicula[]): Pelicula[] {
    return [...peliculas]
      .sort(
        (a, b) =>
          (Number.parseFloat(b.calificacion ?? '0') || 0) - (Number.parseFloat(a.calificacion ?? '0') || 0) ||
          a.nombrePeli.localeCompare(b.nombrePeli)
      )
      .slice(0, Math.min(10, peliculas.length));
  }
}