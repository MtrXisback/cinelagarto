import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { assetUrl } from '../../core/utils/asset.util';
import { refrescarVista } from '../../core/utils/cdr.util';

@Component({
  selector: 'app-hero-video',
  standalone: true,
  template: `
    <div class="hero-video" [class.hero-video--fallback]="usarFallback">
      @if (!usarFallback && fuenteActual) {
        <video
          #videoEl
          class="hero-video__media"
          [src]="fuenteActual"
          autoplay
          muted
          [loop]="!playlistActiva"
          playsinline
          preload="auto"
          [poster]="posterUrl"
          (loadeddata)="onCargado()"
          (canplay)="intentarReproducir()"
          (error)="onError()"
          (ended)="onTerminado()">
        </video>
      } @else {
        <div
          class="hero-video__fallback"
          [style.backgroundImage]="posterFondo"
          aria-hidden="true"></div>
      }
      <div class="hero-video__shade"></div>
      <ng-content />
    </div>
  `,
  styles: [`
    .hero-video {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #000;
    }

    .hero-video__media,
    .hero-video__fallback {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scale(1.04);
    }

    .hero-video__fallback {
      background-size: cover;
      background-position: center;
      animation: kenburns 22s ease-in-out infinite alternate;
    }

    .hero-video__shade {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.05) 18%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.88) 100%);
      pointer-events: none;
    }

    .hero-video--fallback .hero-video__shade {
      background:
        linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.08) 20%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,0.9) 100%);
    }

    @keyframes kenburns {
      from { transform: scale(1.05); }
      to   { transform: scale(1.14); }
    }
  `]
})
export class HeroVideoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() sources: string[] = [
    '/assets/video/hero-shot-1.mp4',
    '/assets/video/hero-shot-2.mp4',
    '/assets/video/hero-shot-3.mp4'
  ];
  @Input() poster = '/assets/hero/hero-poster.jpg';

  @ViewChild('videoEl') private videoRef?: ElementRef<HTMLVideoElement>;

  usarFallback = false;
  fuenteActual = '';
  indiceFuente = 0;
  playlistActiva = false;
  posterUrl = '';
  posterFondo = '';

  private fuentesActivas: string[] = [];
  private reintentosPlay = 0;

  ngOnInit(): void {
    this.posterUrl = assetUrl(this.poster);
    this.posterFondo = `url("${this.posterUrl}")`;
    this.inicializarFuentes();
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this.intentarReproducir());
  }

  ngOnDestroy(): void {
    this.videoRef?.nativeElement?.pause();
  }

  onCargado(): void {
    this.usarFallback = false;
    this.intentarReproducir();
    refrescarVista(this.cdr);
  }

  onError(): void {
    if (this.playlistActiva && this.siguienteEnPlaylist()) {
      this.recargarVideo();
      return;
    }
    this.usarFallback = true;
    refrescarVista(this.cdr);
  }

  onTerminado(): void {
    if (!this.playlistActiva) return;
    this.siguienteEnPlaylist(true);
    this.recargarVideo();
  }

  intentarReproducir(): void {
    const video = this.videoRef?.nativeElement;
    if (!video || this.usarFallback) return;

    video.muted = true;
    video.defaultMuted = true;

    const playPromise = video.play();
    if (!playPromise) return;

    playPromise
      .then(() => {
        this.reintentosPlay = 0;
        this.usarFallback = false;
      })
      .catch(() => {
        if (this.reintentosPlay < 4) {
          this.reintentosPlay += 1;
          window.setTimeout(() => this.intentarReproducir(), 180 * this.reintentosPlay);
        }
      });
  }

  private inicializarFuentes(): void {
    const candidatas = this.sources
      .filter(Boolean)
      .map(assetUrl)
      .filter((src) => !src.includes('hero-loop'));

    const shots = candidatas.filter((src) => src.includes('hero-shot'));

    if (shots.length > 0) {
      this.fuentesActivas = shots;
      this.playlistActiva = shots.length > 1;
      this.indiceFuente = 0;
      this.fuenteActual = shots[0];
      this.usarFallback = false;
      refrescarVista(this.cdr);
      return;
    }

    if (candidatas.length > 0) {
      this.probarFuentes(candidatas);
      return;
    }

    this.usarFallback = true;
  }

  private probarFuentes(candidatas: string[]): void {
    this.probarFuente(0, candidatas);
  }

  private probarFuente(indice: number, candidatas: string[]): void {
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.onloadeddata = () => {
      this.fuentesActivas = [candidatas[indice]];
      this.playlistActiva = false;
      this.indiceFuente = 0;
      this.fuenteActual = candidatas[indice];
      this.usarFallback = false;
      refrescarVista(this.cdr);
      queueMicrotask(() => this.intentarReproducir());
      probe.remove();
    };
    probe.onerror = () => {
      probe.remove();
      if (indice < candidatas.length - 1) {
        this.probarFuente(indice + 1, candidatas);
      } else {
        this.usarFallback = true;
        refrescarVista(this.cdr);
      }
    };
    probe.src = candidatas[indice];
  }

  private siguienteEnPlaylist(loop = false): boolean {
    if (!this.fuentesActivas.length) return false;

    if (loop) {
      this.indiceFuente = (this.indiceFuente + 1) % this.fuentesActivas.length;
    } else if (this.indiceFuente < this.fuentesActivas.length - 1) {
      this.indiceFuente += 1;
    } else {
      return false;
    }

    this.fuenteActual = this.fuentesActivas[this.indiceFuente];
    refrescarVista(this.cdr);
    return true;
  }

  private recargarVideo(): void {
    const video = this.videoRef?.nativeElement;
    if (!video) {
      queueMicrotask(() => this.intentarReproducir());
      return;
    }
    video.load();
    this.intentarReproducir();
  }
}