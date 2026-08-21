import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { FuncionService } from '../../core/services/funcion.service';
import { AsientoService } from '../../core/services/asiento.service';
import { ReservaService } from '../../core/services/reserva.service';
import { AuthService } from '../../core/services/auth.service';
import { MAX_ENTRADAS_POR_COMPRA } from '../../core/constants/reserva.constants';
import { alFinalizarRefresco, refrescarVista } from '../../core/utils/cdr.util';
import { esFuncionReservable } from '../../core/utils/funcion.util';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { Asiento, Funcion } from '../../models';

@Component({
  selector: 'app-seleccion-asientos',
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  template: `
    <div class="container page-wrap animate-in">
      <a [routerLink]="['/peliculas', funcion?.idPeli]" class="back-link">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        Volver a funciones
      </a>

      <div class="page-header">
        <span class="section-label">Reserva</span>
        <h1 class="page-title">Elige tus butacas</h1>
        @if (funcion) {
          <p class="page-subtitle">
            Entrada unitaria <strong>{{ funcion.precio | currency:'PEN':'S/ ' }}</strong>
            · Máximo {{ maxEntradas }} por compra
          </p>
        }
      </div>

      @if (error) { <div class="alert error">{{ error }}</div> }
      @if (exito) { <div class="alert success">{{ exito }}</div> }

      @if (cargando) {
        <div class="loading-state">
          <div class="spinner"></div>
          <span>Cargando sala...</span>
        </div>
      } @else {
        <div class="cinema-layout">
          <div class="cinema-room">
            <div class="screen">
              <div class="screen-glow"></div>
              <span>PANTALLA</span>
            </div>

            <p class="seat-hint">Toca las butacas para seleccionarlas o quitarlas.</p>

            <div class="seat-map">
              @for (asiento of asientos; track asiento.idAsiento) {
                <button
                  type="button"
                  class="seat"
                  [class.ocupado]="asiento.idAsiento != null && ocupados.has(asiento.idAsiento)"
                  [class.seleccionado]="asiento.idAsiento != null && estaSeleccionado(asiento.idAsiento)"
                  [disabled]="asiento.idAsiento == null || ocupados.has(asiento.idAsiento) || (limiteAlcanzado && !estaSeleccionado(asiento.idAsiento!))"
                  (click)="alternarAsiento(asiento)"
                  [title]="'Fila ' + asiento.fila + ', Asiento ' + asiento.numero">
                  <span class="seat-label">{{ asiento.fila }}{{ asiento.numero }}</span>
                </button>
              }
            </div>

            <div class="legend">
              <div class="legend-item"><span class="dot disponible"></span> Disponible</div>
              <div class="legend-item"><span class="dot seleccionado"></span> Seleccionado</div>
              <div class="legend-item"><span class="dot ocupado"></span> Ocupado</div>
            </div>
          </div>

          <aside class="checkout-panel">
            <h3>Tu compra</h3>

            <div class="checkout-counter">
              <span>{{ cantidadSeleccionada }} de {{ maxEntradas }} entradas</span>
            </div>

            @if (cantidadSeleccionada === 0) {
              <p class="checkout-empty">Selecciona al menos una butaca para continuar.</p>
            } @else {
              <ul class="checkout-seats">
                @for (asiento of asientosSeleccionados; track asiento.idAsiento) {
                  <li>
                    <span>Fila {{ asiento.fila }} · Asiento {{ asiento.numero }}</span>
                    <span>{{ funcion?.precio | currency:'PEN':'S/ ' }}</span>
                  </li>
                }
              </ul>
            }

            <div class="checkout-divider"></div>
            <div class="checkout-total">
              <span>Total ({{ cantidadSeleccionada }} {{ cantidadSeleccionada === 1 ? 'entrada' : 'entradas' }})</span>
              <strong>{{ totalCompra | currency:'PEN':'S/ ' }}</strong>
            </div>

            <button
              class="btn-primary"
              [disabled]="cantidadSeleccionada === 0 || reservando"
              (click)="continuarAlPago()">
              {{ reservando ? 'Apartando butacas...' : 'Continuar al pago' }}
            </button>

            <p class="checkout-note">
              Apartamos tus butacas por <strong>10 minutos</strong> mientras completas el pago simulado.
            </p>
          </aside>
        </div>
      }
    </div>
  `,
  styleUrl: './seleccion-asientos.component.scss'
})
export class SeleccionAsientosComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly funcionService = inject(FuncionService);
  private readonly asientoService = inject(AsientoService);
  private readonly reservaService = inject(ReservaService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly maxEntradas = MAX_ENTRADAS_POR_COMPRA;

  funcion: Funcion | null = null;
  asientos: Asiento[] = [];
  ocupados = new Set<number>();
  seleccionados = new Map<number, Asiento>();
  cargando = true;
  reservando = false;
  error = '';
  exito = '';

  get cantidadSeleccionada(): number {
    return this.seleccionados.size;
  }

  get limiteAlcanzado(): boolean {
    return this.cantidadSeleccionada >= this.maxEntradas;
  }

  get asientosSeleccionados(): Asiento[] {
    return [...this.seleccionados.values()].sort(
      (a, b) => a.fila.localeCompare(b.fila) || a.numero - b.numero
    );
  }

  get totalCompra(): number {
    return (this.funcion?.precio ?? 0) * this.cantidadSeleccionada;
  }

  ngOnInit(): void {
    const idFuncion = Number(this.route.snapshot.paramMap.get('id'));
    refrescarVista(this.cdr);

    this.funcionService
      .buscarPorId(idFuncion)
      .pipe(
        switchMap((func) => {
          if (!esFuncionReservable(func.fechaHora)) {
            throw new Error('FUNCION_PASADA');
          }
          this.funcion = func;
          refrescarVista(this.cdr);
          return forkJoin({
            asientos: this.asientoService.buscarPorSala(func.idSala).pipe(catchError(() => of([] as Asiento[]))),
            ocupados: this.reservaService.asientosOcupados(idFuncion).pipe(catchError(() => of([] as number[])))
          });
        }),
        alFinalizarRefresco(this.cdr)
      )
      .subscribe({
        next: ({ asientos, ocupados }) => {
          this.asientos = asientos.sort((a, b) => a.fila.localeCompare(b.fila) || a.numero - b.numero);
          this.ocupados = new Set(ocupados);
          if (asientos.length === 0) {
            this.error = 'No se pudieron cargar los asientos de esta sala.';
          }
          this.cargando = false;
          refrescarVista(this.cdr);
        },
        error: () => {
          this.error = 'Esta función ya pasó o no está disponible para reserva.';
          this.cargando = false;
          refrescarVista(this.cdr);
        }
      });
  }

  estaSeleccionado(idAsiento: number): boolean {
    return this.seleccionados.has(idAsiento);
  }

  alternarAsiento(asiento: Asiento): void {
    if (!asiento.idAsiento || this.ocupados.has(asiento.idAsiento)) return;

    this.error = '';
    this.exito = '';

    if (this.seleccionados.has(asiento.idAsiento)) {
      this.seleccionados.delete(asiento.idAsiento);
    } else {
      if (this.limiteAlcanzado) {
        this.error = `Máximo ${this.maxEntradas} entradas por compra.`;
        refrescarVista(this.cdr);
        return;
      }
      this.seleccionados.set(asiento.idAsiento, asiento);
    }

    refrescarVista(this.cdr);
  }

  continuarAlPago(): void {
    if (!this.funcion?.idFuncion || this.cantidadSeleccionada === 0) return;
    const sesion = this.auth.sesion();
    if (!sesion) return;

    this.reservando = true;
    this.error = '';
    refrescarVista(this.cdr);

    this.reservaService
      .crearLote({
        idFuncion: this.funcion.idFuncion,
        idAsientos: this.asientosSeleccionados.map((a) => a.idAsiento!),
        nombreCliente: sesion.nombre,
        emailCliente: sesion.email
      })
      .subscribe({
        next: (compra) => {
          this.reservando = false;
          this.router.navigate(['/checkout', compra.idCompra]);
        },
        error: (err) => {
          this.reservando = false;
          this.error = err.error?.mensaje ?? err.error?.message ?? 'No se pudieron apartar las butacas. Revisa que sigan disponibles.';
          refrescarVista(this.cdr);
        }
      });
  }
}