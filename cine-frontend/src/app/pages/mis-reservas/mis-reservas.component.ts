import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { DatePipe, CurrencyPipe, SlicePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { ReservaService } from '../../core/services/reserva.service';
import { FuncionService } from '../../core/services/funcion.service';
import { PeliculaService } from '../../core/services/pelicula.service';
import { AsientoService } from '../../core/services/asiento.service';
import { AuthService } from '../../core/services/auth.service';
import { alFinalizarRefresco, refrescarVista } from '../../core/utils/cdr.util';
import { payloadQrCompra } from '../../core/utils/qr-compra.util';
import { QrCodeComponent } from '../../shared/qr-code.component';
import { Asiento, Funcion, Pelicula, Reserva } from '../../models';

interface CompraAgrupada {
  clave: string;
  idCompra: string | null;
  reservas: Reserva[];
  idFuncion: number;
  cantidadEntradas: number;
  precioTotal: number;
  fechaReserva: string;
  fechaValidacion?: string;
  fechaExpiracion?: string;
  fechaPago?: string;
  metodoPago?: string;
  esLegacy: boolean;
  apartadoVigente: boolean;
  segundosRestantes: number;
  estado: 'PENDIENTE' | 'CONFIRMADA' | 'VALIDADA' | 'CANCELADA' | 'MIXTO';
}

@Component({
  selector: 'app-mis-reservas',
  standalone: true,
  imports: [DatePipe, CurrencyPipe, SlicePipe, RouterLink, QrCodeComponent],
  template: `
    <div class="container page-wrap animate-in">
      <div class="page-header">
        <span class="section-label">Mi cuenta</span>
        <h1 class="page-title">Mis reservas</h1>
        <p class="page-subtitle">
          Hola <strong>{{ auth.nombreUsuario() }}</strong>, aquí tienes tus compras agrupadas por función.
          Las nuevas reservas pasan por <strong>checkout y pago simulado</strong> antes de generar el QR.
        </p>
      </div>

      @if (tieneComprasLegacy) {
        <div class="alert info">
          Tienes compras del flujo anterior (ya confirmadas sin checkout). El botón <strong>Completar pago</strong>
          solo aparece en apartados nuevos con estado <strong>Pendiente de pago</strong>.
        </div>
      }

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      @if (cargando) {
        <div class="loading-state">
          <div class="spinner"></div>
          <span>Cargando tus reservas…</span>
        </div>
      } @else if (compras.length === 0) {
        <div class="empty-state">
          <span class="empty-kicker">Sin reservas</span>
          <h3>Tu butaca te espera en cartelera</h3>
          <p>Explora la programación y reserva tu primera función cuando quieras.</p>
          <a routerLink="/cartelera" class="btn-secondary">Ir a la cartelera</a>
        </div>
      } @else {
        <div class="purchases-list">
          @for (compra of compras; track compra.clave) {
            <article class="purchase-card" [class.cancelled]="compra.estado === 'CANCELADA'">
              <header class="purchase-header">
                <div class="purchase-meta">
                  @if (compra.idCompra) {
                    <span class="purchase-kicker">Compra · {{ compra.cantidadEntradas }} {{ compra.cantidadEntradas === 1 ? 'entrada' : 'entradas' }}</span>
                    <span class="purchase-ref">Ref. {{ compra.idCompra | slice:0:8 }}</span>
                  } @else {
                    <span class="purchase-kicker">Reserva individual</span>
                    <span class="purchase-ref">N.º {{ compra.reservas[0].idReserva }}</span>
                  }
                </div>
                <span
                  class="badge"
                  [class.pending]="compra.estado === 'PENDIENTE'"
                  [class.success]="compra.estado === 'CONFIRMADA'"
                  [class.validada]="compra.estado === 'VALIDADA'"
                  [class.danger]="compra.estado === 'CANCELADA'"
                  [class.muted]="compra.estado === 'MIXTO'">
                  {{ etiquetaEstado(compra.estado) }}
                </span>
              </header>

              <div class="purchase-body">
                <div class="purchase-funcion">
                  <span class="label">Función</span>
                  <strong>{{ descripcionFuncion(compra.idFuncion) }}</strong>
                </div>

                <ul class="purchase-seats">
                  @for (res of compra.reservas; track res.idReserva) {
                    <li>
                      <span class="seat-label">{{ etiquetaAsiento(res.idAsiento) }}</span>
                      <span class="seat-price">{{ res.precioTotal | currency:'PEN':'S/ ' }}</span>
                    </li>
                  }
                </ul>

                <div class="purchase-footer">
                  <div class="purchase-detail">
                    <span class="label">{{ compra.estado === 'PENDIENTE' ? 'Apartado el' : 'Fecha de compra' }}</span>
                    <span class="value">{{ compra.fechaReserva | date:'medium' }}</span>
                    @if (compra.estado === 'CONFIRMADA' && compra.fechaPago) {
                      <span class="value-sub">Pagado {{ compra.fechaPago | date:'short' }} · {{ compra.metodoPago }}</span>
                    }
                  </div>
                  <div class="purchase-total">
                    <span class="label">{{ compra.estado === 'PENDIENTE' ? 'Total a pagar' : 'Total pagado' }}</span>
                    <span class="price">{{ compra.precioTotal | currency:'PEN':'S/ ' }}</span>
                  </div>
                </div>

                @if (compra.estado === 'PENDIENTE' && compra.idCompra && compra.apartadoVigente) {
                  <div class="purchase-pending">
                    <p>
                      Apartado activo
                      @if (compra.segundosRestantes > 0) {
                        · expira en <strong>{{ textoCountdown(compra.segundosRestantes) }}</strong>
                      }
                    </p>
                    <a [routerLink]="['/checkout', compra.idCompra]" class="btn-primary btn-pay-pending">Completar pago</a>
                  </div>
                } @else if (compra.estado === 'PENDIENTE' && compra.idCompra && !compra.apartadoVigente) {
                  <div class="purchase-pending purchase-pending--expired">
                    <p>El tiempo de este apartado expiró. Las butacas fueron liberadas; reserva de nuevo en cartelera.</p>
                    <a routerLink="/cartelera" class="btn-secondary btn-pay-pending">Ir a cartelera</a>
                  </div>
                }

                @if (compra.esLegacy) {
                  <p class="purchase-legacy-note">Compra confirmada con el flujo anterior (sin paso de pago simulado).</p>
                }

                @if (compra.idCompra && (compra.estado === 'CONFIRMADA' || compra.estado === 'VALIDADA')) {
                  <div class="purchase-qr" [class.purchase-qr--used]="compra.estado === 'VALIDADA'">
                    <div class="purchase-qr__copy">
                      <span class="label">Código de ingreso</span>
                      @if (compra.estado === 'CONFIRMADA') {
                        <p>Presenta este QR en el control de acceso del cine.</p>
                      } @else if (compra.estado === 'VALIDADA') {
                        <p>Entrada ya utilizada en el cine.</p>
                      } @else {
                        <p>Consulta el estado de tu compra en taquilla.</p>
                      }
                    </div>
                    <app-qr-code
                      [payload]="qrCompra(compra.idCompra)"
                      [muted]="compra.estado === 'VALIDADA'"
                      alt="QR de entrada" />
                  </div>
                }
              </div>

              @if (compra.estado === 'CONFIRMADA' || compra.estado === 'PENDIENTE') {
                <button
                  class="btn-cancel"
                  (click)="cancelarCompra(compra)"
                  [disabled]="cancelando === compra.clave">
                  {{ cancelando === compra.clave ? 'Cancelando…' : textoCancelar(compra) }}
                </button>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './mis-reservas.component.scss'
})
export class MisReservasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly reservaService = inject(ReservaService);
  private readonly funcionService = inject(FuncionService);
  private readonly peliculaService = inject(PeliculaService);
  private readonly asientoService = inject(AsientoService);
  private readonly cdr = inject(ChangeDetectorRef);

  reservas: Reserva[] = [];
  funciones: Funcion[] = [];
  peliculas: Pelicula[] = [];
  asientos: Asiento[] = [];
  cargando = true;
  error = '';
  mensaje = '';
  cancelando: string | null = null;

  get tieneComprasLegacy(): boolean {
    return this.compras.some((c) => c.esLegacy);
  }

  get compras(): CompraAgrupada[] {
    const email = this.auth.sesion()?.email;
    const nombre = this.auth.nombreUsuario();
    const propias = this.reservas.filter(
      (r) =>
        (r.emailCliente === email || r.nombreCliente === nombre) &&
        r.estado !== 'CANCELADA'
    );

    const grupos = new Map<string, Reserva[]>();

    for (const reserva of propias) {
      const clave = reserva.idCompra
        ? `compra:${reserva.idCompra}`
        : `reserva:${reserva.idReserva}`;
      const lista = grupos.get(clave) ?? [];
      lista.push(reserva);
      grupos.set(clave, lista);
    }

    return [...grupos.entries()]
      .map(([clave, reservas]) => this.armarCompra(clave, reservas))
      .sort(
        (a, b) =>
          new Date(b.fechaReserva).getTime() - new Date(a.fechaReserva).getTime()
      );
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(silencioso = false): void {
    if (!silencioso) {
      this.cargando = true;
      refrescarVista(this.cdr);
    }

    this.cargarDatos()
      .pipe(alFinalizarRefresco(this.cdr))
      .subscribe({
        next: (data) => {
          this.reservas = data.reservas;
          this.funciones = data.funciones;
          this.peliculas = data.peliculas;
          this.asientos = data.asientos;
          this.cargando = false;
          refrescarVista(this.cdr);
        },
        error: () => {
          this.error = silencioso
            ? 'No se pudieron actualizar las reservas'
            : 'No se pudieron cargar las reservas';
          this.cargando = false;
          refrescarVista(this.cdr);
        }
      });
  }

  private cargarDatos() {
    return forkJoin({
      reservas: this.reservaService.listar().pipe(catchError(() => of([] as Reserva[]))),
      funciones: this.funcionService.listar().pipe(catchError(() => of([] as Funcion[]))),
      peliculas: this.peliculaService.listar().pipe(catchError(() => of([] as Pelicula[]))),
      asientos: this.asientoService.listar().pipe(catchError(() => of([] as Asiento[])))
    });
  }

  descripcionFuncion(idFuncion: number): string {
    const funcion = this.funciones.find((f) => f.idFuncion === idFuncion);
    if (!funcion) return `Función #${idFuncion}`;
    const peli =
      this.peliculas.find((p) => p.idPeli === funcion.idPeli)?.nombrePeli ?? 'Película';
    const fecha = new Date(funcion.fechaHora);
    const fechaTxt = isNaN(fecha.getTime())
      ? funcion.fechaHora
      : fecha.toLocaleString('es-PE', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        });
    return `${peli} · ${fechaTxt}`;
  }

  etiquetaAsiento(idAsiento: number): string {
    const asiento = this.asientos.find((a) => a.idAsiento === idAsiento);
    return asiento ? `Fila ${asiento.fila} · Asiento ${asiento.numero}` : `Asiento #${idAsiento}`;
  }

  etiquetaEstado(estado: CompraAgrupada['estado']): string {
    if (estado === 'MIXTO') return 'Parcial';
    if (estado === 'VALIDADA') return 'Utilizada';
    if (estado === 'PENDIENTE') return 'Pendiente de pago';
    if (estado === 'CONFIRMADA') return 'Pagada';
    return estado;
  }

  textoCountdown(segundos: number): string {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  qrCompra(idCompra: string): string {
    return payloadQrCompra(idCompra);
  }

  textoCancelar(compra: CompraAgrupada): string {
    return compra.idCompra && compra.cantidadEntradas > 1
      ? 'Cancelar compra completa'
      : 'Cancelar reserva';
  }

  cancelarCompra(compra: CompraAgrupada): void {
    const confirmar = compra.idCompra && compra.cantidadEntradas > 1
      ? `¿Cancelar la compra completa (${compra.cantidadEntradas} entradas)?`
      : '¿Cancelar esta reserva?';
    if (!confirm(confirmar)) return;

    this.cancelando = compra.clave;
    this.error = '';
    this.mensaje = '';
    refrescarVista(this.cdr);

    const alTerminar = (): void => {
      this.cancelando = null;
      refrescarVista(this.cdr);
    };

    const alExito = (): void => {
      this.mensaje = compra.idCompra
        ? 'Compra cancelada correctamente.'
        : 'Reserva cancelada correctamente.';
      this.cargar(true);
    };

    const alError = (err: { status?: number; error?: { mensaje?: string; message?: string } }): void => {
      if (err.status === 401) {
        this.error =
          'Tu sesión expiró. Cierra sesión, vuelve a ingresar e intenta cancelar de nuevo.';
      } else {
        this.error = err.error?.mensaje ?? err.error?.message ?? 'No se pudo cancelar';
      }
      refrescarVista(this.cdr);
    };

    if (compra.idCompra) {
      this.reservaService
        .cancelarLote(compra.idCompra)
        .pipe(finalize(alTerminar))
        .subscribe({ next: alExito, error: alError });
      return;
    }

    this.reservaService
      .cancelar(compra.reservas[0].idReserva!)
      .pipe(finalize(alTerminar))
      .subscribe({ next: alExito, error: alError });
  }

  private armarCompra(clave: string, reservas: Reserva[]): CompraAgrupada {
    const ordenadas = [...reservas].sort(
      (a, b) => (a.idAsiento ?? 0) - (b.idAsiento ?? 0)
    );
    const estados = new Set(ordenadas.map((r) => r.estado));
    let estado: CompraAgrupada['estado'] = 'CONFIRMADA';
    if (estados.size > 1) {
      estado = 'MIXTO';
    } else if (estados.has('PENDIENTE')) {
      estado = 'PENDIENTE';
    } else if (estados.has('VALIDADA')) {
      estado = 'VALIDADA';
    } else if (estados.has('CANCELADA')) {
      estado = 'CANCELADA';
    }

    const fechaReserva =
      ordenadas
        .map((r) => r.fechaReserva)
        .filter(Boolean)
        .sort()
        .reverse()[0] ?? '';

    const fechaValidacion =
      ordenadas
        .map((r) => r.fechaValidacion)
        .filter(Boolean)
        .sort()
        .reverse()[0];

    const fechaExpiracion =
      ordenadas
        .map((r) => r.fechaExpiracion)
        .filter(Boolean)
        .sort()
        .reverse()[0];

    const fechaPago =
      ordenadas
        .map((r) => r.fechaPago)
        .filter(Boolean)
        .sort()
        .reverse()[0];

    const metodoPago = ordenadas.find((r) => r.metodoPago)?.metodoPago;
    const segundosRestantes = this.calcularSegundosRestantes(fechaExpiracion);
    const apartadoVigente = estado !== 'PENDIENTE' || segundosRestantes > 0;
    const esLegacy = estado === 'CONFIRMADA' && !fechaPago;

    return {
      clave,
      idCompra: ordenadas[0].idCompra ?? null,
      reservas: ordenadas,
      idFuncion: ordenadas[0].idFuncion,
      cantidadEntradas: ordenadas.length,
      precioTotal: ordenadas.reduce((sum, r) => sum + (r.precioTotal ?? 0), 0),
      fechaReserva,
      fechaValidacion,
      fechaExpiracion,
      fechaPago,
      metodoPago,
      esLegacy,
      apartadoVigente,
      segundosRestantes,
      estado
    };
  }

  private calcularSegundosRestantes(fechaExpiracion?: string): number {
    if (!fechaExpiracion) return 0;
    const restantes = Math.floor((new Date(fechaExpiracion).getTime() - Date.now()) / 1000);
    return Math.max(0, restantes);
  }
}