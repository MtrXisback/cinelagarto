import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { catchError, forkJoin, of } from 'rxjs';
import { PeliculaService } from '../../core/services/pelicula.service';
import { FuncionService } from '../../core/services/funcion.service';
import { CineService } from '../../core/services/cine.service';
import { SalaService } from '../../core/services/sala.service';
import { alFinalizarRefresco, refrescarVista } from '../../core/utils/cdr.util';
import { esFuncionReservable } from '../../core/utils/funcion.util';
import { idCineDeSala } from '../../core/utils/sala.util';
import { Cine, Funcion, Pelicula, Sala } from '../../models';
import { PeliculaPosterComponent } from '../../shared/pelicula-poster/pelicula-poster.component';

interface SedeOpcion {
  idCine: number;
  nombre: string;
  direccion: string;
  ciudad: string;
  cantidad: number;
}

interface DiaOpcion {
  clave: string;
  etiqueta: string;
  diaSemana: string;
  diaNum: string;
  mes: string;
  cantidad: number;
}

@Component({
  selector: 'app-pelicula-detalle',
  standalone: true,
  imports: [RouterLink, DatePipe, CurrencyPipe, PeliculaPosterComponent],
  template: `
    <div class="container page-wrap animate-in">
      <a routerLink="/cartelera" class="back-link">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        Volver a cartelera
      </a>

      @if (cargandoPelicula && !pelicula) {
        <div class="loading-state">
          <div class="spinner"></div>
          <span>Cargando película...</span>
        </div>
      } @else if (pelicula) {
        <div class="movie-hero">
          <div class="movie-hero-poster">
            <app-pelicula-poster [pelicula]="pelicula" variante="hero" />
          </div>
          <div class="movie-hero-info">
            <span class="section-label">Ficha · Cartelera</span>
            <h1>{{ pelicula.nombrePeli }}</h1>
            <div class="badges">
              <span class="badge">{{ pelicula.categoria }}</span>
              <span class="badge gold">{{ pelicula.clasificacion }}</span>
              <span class="badge star">★ {{ pelicula.calificacion }}</span>
            </div>
            <p class="movie-year">Estreno {{ pelicula.anio }}</p>
            @if (esChocolatada()) {
              <p class="movie-desc easter-desc">
                El documental más comentado del país: panetones, chocolatada y una lección sobre organizar sin perder el control.
                Una rareza de culto, en la línea más irreverente de nuestra cartelera.
              </p>
            } @else {
              <p class="movie-desc">Elige tu sede y el día que prefieras para ver los horarios disponibles.</p>
            }
          </div>
        </div>

        <section class="funciones-section">
          <div class="section-head">
            <div>
              <span class="section-label">Reserva</span>
              <h2>Horarios y sedes</h2>
            </div>
            @if (!cargandoFunciones && sedeSeleccionada && funcionesVisibles.length > 0) {
              <span class="count-badge">{{ funcionesVisibles.length }} en {{ nombreSedeActiva() }}</span>
            } @else if (!cargandoFunciones && sedesDisponibles.length > 0) {
              <span class="count-badge">{{ totalFunciones }} funciones en {{ sedesDisponibles.length }} sedes</span>
            }
          </div>

          @if (cargandoFunciones) {
            <div class="loading-state loading-state--section">
              <div class="spinner"></div>
              <span>Cargando horarios disponibles...</span>
            </div>
          } @else if (errorFunciones) {
            <div class="empty-state">
              <span class="empty-kicker">Error</span>
              <h3>No pudimos cargar los horarios</h3>
              <p>{{ errorFunciones }}</p>
            </div>
          } @else if (totalFunciones === 0) {
            <div class="empty-state">
              <span class="empty-kicker">Sin horarios</span>
              <h3>No hay funciones disponibles</h3>
              <p>Esta película todavía no tiene proyecciones programadas. Vuelve pronto o explora otra en cartelera.</p>
            </div>
          } @else {
            <div class="filtro-paso">
              <p class="filtro-paso__titulo">1 · Elige tu sede</p>
              <div class="sede-grid">
                @for (sede of sedesDisponibles; track sede.idCine) {
                  <button
                    type="button"
                    class="sede-card"
                    [class.sede-card--active]="sedeSeleccionada === sede.idCine"
                    [disabled]="transicionandoHorarios"
                    (click)="seleccionarSede(sede.idCine)"
                  >
                    <span class="sede-card__nombre">{{ sede.nombre }}</span>
                    <span class="sede-card__meta">{{ sede.ciudad }}</span>
                    <span class="sede-card__count">{{ sede.cantidad }} funciones</span>
                  </button>
                }
              </div>
            </div>

            @if (sedeSeleccionada) {
              <div
                class="sede-panel"
                [class.sede-panel--refresh]="transicionandoHorarios"
                [attr.data-sede]="sedeSeleccionada"
              >
                <div class="sede-panel__resumen">
                  <div>
                    <p class="sede-panel__kicker">Programación en</p>
                    <h3 class="sede-panel__nombre">{{ nombreSedeActiva() }}</h3>
                    @if (metaSedeActiva()) {
                      <p class="sede-panel__meta">{{ metaSedeActiva() }}</p>
                    }
                  </div>
                  <span class="sede-panel__total">{{ totalFuncionesSede }} funciones</span>
                </div>

                @if (diasEnSede.length === 0 && !transicionandoHorarios) {
                  <div class="empty-state empty-state--compact">
                    <span class="empty-kicker">Sin horarios</span>
                    <h3>No hay funciones disponibles en esta sede</h3>
                    <p>Prueba otra sede o vuelve más tarde cuando se programe una nueva función.</p>
                  </div>
                } @else {
                  <div class="filtro-paso filtro-paso--dias">
                    <p class="filtro-paso__titulo">2 · Elige el día en {{ nombreSedeActiva() }}</p>
                    <div
                      class="dia-scroll"
                      role="tablist"
                      aria-label="Días disponibles"
                      [attr.data-sede]="sedeSeleccionada"
                    >
                      @for (dia of diasEnSede; track trackDia(dia)) {
                        <button
                          type="button"
                          class="dia-chip"
                          role="tab"
                          [attr.aria-selected]="diaSeleccionado === dia.clave"
                          [class.dia-chip--active]="diaSeleccionado === dia.clave"
                          [disabled]="transicionandoHorarios"
                          (click)="seleccionarDia(dia.clave)"
                        >
                          <span class="dia-chip__label">{{ dia.etiqueta }}</span>
                          <span class="dia-chip__fecha">
                            <span class="dia-chip__num">{{ dia.diaNum }}</span>
                            <span class="dia-chip__mes">{{ dia.mes }}</span>
                          </span>
                          <span class="dia-chip__count">{{ dia.cantidad }}</span>
                        </button>
                      }
                    </div>
                  </div>

                  @if (transicionandoHorarios) {
                    <div class="horarios-placeholder" aria-live="polite" aria-busy="true">
                      <p class="horarios-placeholder__label">Actualizando horarios…</p>
                      @for (fila of skeletonFilas; track fila) {
                        <div class="horario-skeleton"></div>
                      }
                    </div>
                  } @else if (diaSeleccionado) {
                    <div class="horarios-block" [attr.data-vista]="claveVistaHorarios">
                      <div class="horarios-head">
                        <h3>{{ tituloDiaSeleccionado() }} · {{ nombreSedeActiva() }}</h3>
                        @if (funcionesVisibles.length > 0) {
                          <span>{{ funcionesVisibles.length }} horarios</span>
                        }
                      </div>

                      @if (funcionesVisibles.length === 0) {
                        <div class="empty-state empty-state--compact">
                          <span class="empty-kicker">Sin horarios</span>
                          <h3>No hay funciones disponibles en este horario</h3>
                          <p>No hay proyecciones para la sede y fecha seleccionadas. Elige otro día u otra sede.</p>
                        </div>
                      } @else {
                        <div class="horarios-list">
                          @for (func of funcionesVisibles; track func.idFuncion) {
                            <article class="horario-row">
                              <div class="horario-row__time">
                                <strong>{{ func.fechaHora | date:'shortTime':'':'es-PE' }}</strong>
                                <span>{{ func.fechaHora | date:'EEEE':'':'es-PE' }}</span>
                              </div>
                              <div class="horario-row__sala">
                                <span class="horario-row__sala-nombre">{{ etiquetaSala(func.idSala) }}</span>
                                <span class="horario-row__pantalla">{{ tipoPantalla(func.idSala) }}</span>
                              </div>
                              <div class="horario-row__precio" title="Precio registrado en la función">
                                {{ func.precio | currency:'PEN':'S/ ' }}
                              </div>
                              <a [routerLink]="['/funciones', func.idFuncion, 'asientos']" class="btn-ticket">
                                Reservar
                              </a>
                            </article>
                          }
                        </div>
                      }
                    </div>
                  }
                }
              </div>
            }
          }
        </section>
      }
    </div>
  `,
  styleUrl: './pelicula-detalle.component.scss'
})
export class PeliculaDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly peliculaService = inject(PeliculaService);
  private readonly funcionService = inject(FuncionService);
  private readonly cineService = inject(CineService);
  private readonly salaService = inject(SalaService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly zonaHoraria = 'America/Lima';

  pelicula: Pelicula | null = null;
  funcionesActivas: Funcion[] = [];
  cines: Cine[] = [];
  salas: Sala[] = [];
  sedesDisponibles: SedeOpcion[] = [];
  diasEnSede: DiaOpcion[] = [];
  funcionesVisibles: Funcion[] = [];
  sedeSeleccionada: number | null = null;
  diaSeleccionado: string | null = null;
  cargandoPelicula = true;
  cargandoFunciones = true;
  errorFunciones = '';
  transicionandoHorarios = false;

  readonly skeletonFilas = [0, 1, 2];

  private transicionTimer: ReturnType<typeof setTimeout> | null = null;

  get totalFunciones(): number {
    return this.funcionesActivas.length;
  }

  get claveVistaHorarios(): string {
    return `${this.sedeSeleccionada ?? ''}-${this.diaSeleccionado ?? ''}`;
  }

  get totalFuncionesSede(): number {
    if (this.sedeSeleccionada == null) return 0;
    return this.funcionesPorSede(this.sedeSeleccionada).length;
  }

  esChocolatada(): boolean {
    return this.pelicula?.nombrePeli?.toLowerCase().includes('chocolatada') ?? false;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    refrescarVista(this.cdr);

    this.peliculaService.buscarPorId(id).pipe(alFinalizarRefresco(this.cdr)).subscribe({
      next: (peli) => {
        this.pelicula = peli;
        this.cargandoPelicula = false;
        refrescarVista(this.cdr);
      },
      error: () => {
        this.cargandoPelicula = false;
        refrescarVista(this.cdr);
      }
    });

    forkJoin({
      funciones: this.funcionService.buscarPorPelicula(id).pipe(catchError(() => of([] as Funcion[]))),
      salas: this.salaService.listar().pipe(catchError(() => of([] as Sala[]))),
      cines: this.cineService.listar().pipe(catchError(() => of([] as Cine[])))
    })
      .pipe(alFinalizarRefresco(this.cdr))
      .subscribe({
        next: ({ funciones, salas, cines }) => {
          this.salas = salas;
          this.cines = cines;
          this.funcionesActivas = funciones
            .filter((f) => f.estado === 'ACTIVA' && esFuncionReservable(f.fechaHora))
            .sort((a, b) => new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime());

          if (salas.length === 0 || cines.length === 0) {
            this.errorFunciones = 'No se pudo cargar la información de sedes. Verifica que el servicio de infraestructura esté activo.';
          }

          this.reconstruirSedes();
          this.cargandoFunciones = false;
          refrescarVista(this.cdr);
        },
        error: () => {
          this.errorFunciones = 'No se pudieron cargar los horarios. Intenta recargar la página.';
          this.cargandoFunciones = false;
          refrescarVista(this.cdr);
        }
      });
  }

  seleccionarSede(idCine: number): void {
    this.aplicarCambioSede(idCine, true);
  }

  seleccionarDia(clave: string): void {
    if (clave === this.diaSeleccionado || this.transicionandoHorarios) return;
    this.animarCambioHorarios(() => {
      this.diaSeleccionado = clave;
      this.reconstruirHorarios();
    }, 140);
  }

  trackDia(dia: DiaOpcion): string {
    return `${this.sedeSeleccionada}-${dia.clave}`;
  }

  nombreSedeActiva(): string {
    const sede = this.sedesDisponibles.find((s) => s.idCine === this.sedeSeleccionada);
    return sede?.nombre ?? '';
  }

  metaSedeActiva(): string {
    const sede = this.sedesDisponibles.find((s) => s.idCine === this.sedeSeleccionada);
    if (!sede) return '';
    return [sede.ciudad, sede.direccion].filter(Boolean).join(' · ');
  }

  tituloDiaSeleccionado(): string {
    const dia = this.diasEnSede.find((d) => d.clave === this.diaSeleccionado);
    if (!dia) return '';
    if (dia.etiqueta === 'Hoy' || dia.etiqueta === 'Mañana') {
      return `${dia.etiqueta} · ${dia.diaSemana} ${dia.diaNum} ${dia.mes}`;
    }
    return `${dia.diaSemana} ${dia.diaNum} de ${dia.mes}`;
  }

  etiquetaSala(idSala: number): string {
    const sala = this.salas.find((s) => s.idSala === idSala);
    return sala ? `Sala ${sala.numSala}` : `Sala #${idSala}`;
  }

  tipoPantalla(idSala: number): string {
    return this.salas.find((s) => s.idSala === idSala)?.tipoPantalla ?? '';
  }

  private reconstruirSedes(): void {
    const conteo = new Map<number, number>();

    for (const funcion of this.funcionesActivas) {
      const idCine = this.idCineDeSala(funcion.idSala);
      if (idCine == null) continue;
      conteo.set(idCine, (conteo.get(idCine) ?? 0) + 1);
    }

    this.sedesDisponibles = [...conteo.entries()]
      .map(([idCine, cantidad]) => {
        const cine = this.cines.find((c) => c.idCine === idCine);
        return {
          idCine,
          nombre: this.nombreCorto(cine?.nombreCine ?? `Sede ${idCine}`),
          direccion: cine?.direccion ?? '',
          ciudad: cine?.ciudad ?? 'Lima',
          cantidad
        };
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    if (this.sedesDisponibles.length === 0) {
      this.sedeSeleccionada = null;
      this.diasEnSede = [];
      this.funcionesVisibles = [];
      this.diaSeleccionado = null;
      refrescarVista(this.cdr);
      return;
    }

    const sedeValida = this.sedesDisponibles.some((s) => s.idCine === this.sedeSeleccionada);
    if (!sedeValida) {
      this.aplicarCambioSede(this.sedesDisponibles[0].idCine, false);
    } else {
      this.reconstruirDias();
    }
  }

  private aplicarCambioSede(idCine: number, animar: boolean): void {
    if (this.transicionandoHorarios) return;
    if (idCine === this.sedeSeleccionada && this.diasEnSede.length > 0) return;

    const aplicar = () => {
      this.sedeSeleccionada = idCine;
      this.diaSeleccionado = null;
      this.funcionesVisibles = [];
      this.reconstruirDias();
    };

    if (!animar || this.cargandoFunciones) {
      aplicar();
      refrescarVista(this.cdr);
      return;
    }

    this.animarCambioHorarios(aplicar, 200);
  }

  private animarCambioHorarios(aplicar: () => void, duracion = 180): void {
    if (this.transicionTimer) {
      clearTimeout(this.transicionTimer);
    }

    this.transicionandoHorarios = true;
    this.funcionesVisibles = [];
    refrescarVista(this.cdr);

    this.transicionTimer = setTimeout(() => {
      aplicar();
      this.transicionandoHorarios = false;
      this.transicionTimer = null;
      refrescarVista(this.cdr);
    }, duracion);
  }

  private reconstruirDias(): void {
    if (this.sedeSeleccionada == null) {
      this.diasEnSede = [];
      this.funcionesVisibles = [];
      this.diaSeleccionado = null;
      refrescarVista(this.cdr);
      return;
    }

    const funcionesSede = this.funcionesPorSede(this.sedeSeleccionada);
    const conteo = new Map<string, number>();

    for (const funcion of funcionesSede) {
      const clave = this.claveFecha(funcion.fechaHora);
      conteo.set(clave, (conteo.get(clave) ?? 0) + 1);
    }

    this.diasEnSede = [...conteo.entries()]
      .map(([clave, cantidad]) => this.crearDiaOpcion(clave, cantidad))
      .sort((a, b) => a.clave.localeCompare(b.clave));

    const diaValido = this.diasEnSede.some((d) => d.clave === this.diaSeleccionado);
    if (!diaValido) {
      this.diaSeleccionado = this.diasEnSede[0]?.clave ?? null;
    }

    this.reconstruirHorarios();
    refrescarVista(this.cdr);
  }

  private reconstruirHorarios(): void {
    if (this.sedeSeleccionada == null || !this.diaSeleccionado) {
      this.funcionesVisibles = [];
      refrescarVista(this.cdr);
      return;
    }

    this.funcionesVisibles = this.funcionesPorSede(this.sedeSeleccionada).filter(
      (f) => this.claveFecha(f.fechaHora) === this.diaSeleccionado && esFuncionReservable(f.fechaHora)
    );
    refrescarVista(this.cdr);
  }

  private funcionesPorSede(idCine: number): Funcion[] {
    const salasSede = new Set(
      this.salas
        .filter((s) => idCineDeSala(s) === idCine)
        .map((s) => s.idSala)
        .filter((id): id is number => id != null)
    );
    return this.funcionesActivas.filter((f) => salasSede.has(f.idSala));
  }

  private idCineDeSala(idSala: number): number | null {
    return idCineDeSala(this.salas.find((s) => s.idSala === idSala));
  }

  private nombreCorto(nombre: string): string {
    return nombre.replace(/^Cine Lagarto\s*/i, '').trim() || nombre;
  }

  private claveFecha(iso: string): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: this.zonaHoraria,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(iso));
  }

  private crearDiaOpcion(clave: string, cantidad: number): DiaOpcion {
    const fecha = new Date(`${clave}T12:00:00`);
    const hoy = this.claveFecha(new Date().toISOString());
    const manana = this.claveFecha(new Date(Date.now() + 86_400_000).toISOString());

    let etiqueta = '';
    if (clave === hoy) {
      etiqueta = 'Hoy';
    } else if (clave === manana) {
      etiqueta = 'Mañana';
    }

    return {
      clave,
      etiqueta,
      diaSemana: new Intl.DateTimeFormat('es-PE', {
        timeZone: this.zonaHoraria,
        weekday: 'short'
      }).format(fecha),
      diaNum: new Intl.DateTimeFormat('es-PE', {
        timeZone: this.zonaHoraria,
        day: 'numeric'
      }).format(fecha),
      mes: new Intl.DateTimeFormat('es-PE', {
        timeZone: this.zonaHoraria,
        month: 'short'
      }).format(fecha),
      cantidad
    };
  }
}