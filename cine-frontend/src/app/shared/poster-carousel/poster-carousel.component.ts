import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { refrescarVista } from '../../core/utils/cdr.util';
import { Pelicula } from '../../models';
import { PeliculaPosterComponent } from '../pelicula-poster/pelicula-poster.component';

@Component({
  selector: 'app-poster-carousel',
  standalone: true,
  imports: [RouterLink, PeliculaPosterComponent],
  template: `
    <div
      class="poster-carousel"
      (mouseenter)="pausarAutoplay()"
      (mouseleave)="reanudarAutoplay()"
      (focusin)="pausarAutoplay()"
      (focusout)="reanudarAutoplay()">
      <div class="poster-carousel__header">
        <div class="poster-carousel__head">
          <ng-content select="[carousel-header]" />
        </div>
        @if (peliculas.length > 1) {
          <div class="poster-carousel__status" aria-hidden="true">
            <span class="poster-carousel__counter">{{ indiceActivo + 1 }} / {{ peliculas.length }}</span>
            <div class="poster-carousel__progress">
              <span class="poster-carousel__progress-fill" [style.width.%]="progresoIndicador"></span>
            </div>
          </div>
        }
      </div>

      <div class="poster-carousel__stage">
        <div class="poster-carousel__fade poster-carousel__fade--left" aria-hidden="true"></div>
        <div class="poster-carousel__fade poster-carousel__fade--right" aria-hidden="true"></div>

        @if (tieneOverflow) {
          <button
            type="button"
            class="poster-carousel__edge poster-carousel__edge--prev"
            (click)="anterior()"
            [disabled]="!puedeRetroceder && !autoplayActivo"
            aria-label="Película anterior">
            <span aria-hidden="true"></span>
          </button>
          <button
            type="button"
            class="poster-carousel__edge poster-carousel__edge--next"
            (click)="siguiente()"
            aria-label="Siguiente película">
            <span aria-hidden="true"></span>
          </button>
        }

        <div
          #track
          class="poster-carousel__track"
          (scroll)="onScroll()"
          tabindex="0"
          role="region"
          aria-roledescription="carrusel"
          aria-label="Películas destacadas">
          @for (peli of peliculas; track peli.idPeli; let i = $index) {
            <a
              [routerLink]="['/peliculas', peli.idPeli]"
              class="poster-carousel__slide"
              [class.is-active]="i === indiceActivo">
              <div class="poster-carousel__frame">
                <span class="poster-carousel__index">{{ (i + 1).toString().padStart(2, '0') }}</span>
                <app-pelicula-poster [pelicula]="peli" variante="card" />
              </div>
              <div class="poster-carousel__copy">
                <span class="poster-carousel__name">{{ peli.nombrePeli }}</span>
                <span class="poster-carousel__meta">{{ peli.anio }} · ★ {{ peli.calificacion || '—' }}</span>
              </div>
            </a>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: './poster-carousel.component.scss'
})
export class PosterCarouselComponent implements AfterViewInit, OnChanges {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  @Input({ required: true }) peliculas: Pelicula[] = [];

  @ViewChild('track') private trackRef?: ElementRef<HTMLElement>;

  puedeRetroceder = false;
  puedeAvanzar = false;
  tieneOverflow = false;
  indiceActivo = 0;
  progresoIndicador = 0;
  autoplayActivo = false;

  private pausaAutoplay = false;
  private timerAutoplay?: number;
  private tickProgreso?: number;
  private ultimoTick = 0;
  private readonly intervaloMs = 5200;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['peliculas']) {
      queueMicrotask(() => {
        this.actualizarControles();
        this.reiniciarAutoplay();
      });
    }
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => {
      this.actualizarControles();
      this.iniciarAutoplay();
    });

    fromEvent(window, 'resize')
      .pipe(debounceTime(120), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.actualizarControles());
  }

  pausarAutoplay(): void {
    this.pausaAutoplay = true;
    this.detenerTickProgreso();
  }

  reanudarAutoplay(): void {
    this.pausaAutoplay = false;
    this.reiniciarProgreso();
  }

  anterior(): void {
    this.desplazar(-1);
    this.reiniciarAutoplay();
  }

  siguiente(): void {
    this.desplazar(1);
    this.reiniciarAutoplay();
  }

  onScroll(): void {
    this.actualizarControles();
    this.reiniciarProgreso();
  }

  actualizarControles(): void {
    const track = this.trackRef?.nativeElement;
    if (!track) return;

    const margen = 6;
    this.tieneOverflow = track.scrollWidth > track.clientWidth + margen;
    this.puedeRetroceder = track.scrollLeft > margen;
    this.puedeAvanzar = track.scrollLeft + track.clientWidth < track.scrollWidth - margen;
    this.indiceActivo = this.calcularIndiceActivo(track);
    refrescarVista(this.cdr);
  }

  private iniciarAutoplay(): void {
    if (this.timerAutoplay || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    this.autoplayActivo = true;
    this.reiniciarProgreso();

    this.timerAutoplay = window.setInterval(() => {
      if (this.pausaAutoplay) return;

      const track = this.trackRef?.nativeElement;
      if (!track) return;

      this.actualizarControles();
      if (!this.tieneOverflow) return;

      if (!this.puedeAvanzar) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }

      this.desplazar(1);
    }, this.intervaloMs);

    this.destroyRef.onDestroy(() => {
      if (this.timerAutoplay) window.clearInterval(this.timerAutoplay);
      this.detenerTickProgreso();
    });
  }

  private reiniciarAutoplay(): void {
    if (this.timerAutoplay) {
      window.clearInterval(this.timerAutoplay);
      this.timerAutoplay = undefined;
    }
    this.iniciarAutoplay();
  }

  private reiniciarProgreso(): void {
    if (!this.autoplayActivo || this.pausaAutoplay) {
      this.progresoIndicador = 0;
      refrescarVista(this.cdr);
      return;
    }

    this.detenerTickProgreso();
    this.ultimoTick = performance.now();
    this.progresoIndicador = 0;

    this.tickProgreso = window.setInterval(() => {
      const transcurrido = performance.now() - this.ultimoTick;
      this.progresoIndicador = Math.min(100, (transcurrido / this.intervaloMs) * 100);
      refrescarVista(this.cdr);
    }, 40);
  }

  private detenerTickProgreso(): void {
    if (this.tickProgreso) {
      window.clearInterval(this.tickProgreso);
      this.tickProgreso = undefined;
    }
  }

  private desplazar(direccion: 1 | -1): void {
    const track = this.trackRef?.nativeElement;
    if (!track) return;

    const slide = track.querySelector<HTMLElement>('.poster-carousel__slide');
    const gap = Number.parseFloat(getComputedStyle(track).gap || '20');
    const paso = slide ? slide.offsetWidth + gap : track.clientWidth * 0.78;

    track.scrollBy({
      left: paso * direccion,
      behavior: 'smooth'
    });
  }

  private calcularIndiceActivo(track: HTMLElement): number {
    const slides = [...track.querySelectorAll<HTMLElement>('.poster-carousel__slide')];
    if (!slides.length) return 0;

    const centro = track.scrollLeft + track.clientWidth * 0.35;
    let mejor = 0;
    let menorDist = Number.POSITIVE_INFINITY;

    slides.forEach((slide, index) => {
      const dist = Math.abs(slide.offsetLeft - centro);
      if (dist < menorDist) {
        menorDist = dist;
        mejor = index;
      }
    });

    return mejor;
  }
}