import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReservaService } from '../../core/services/reserva.service';
import { MINUTOS_APARTADO, METODOS_PAGO, MetodoPago } from '../../core/constants/pago.constants';
import { refrescarVista } from '../../core/utils/cdr.util';
import { payloadQrYape } from '../../core/utils/qr-yape.util';
import { QrCodeComponent } from '../../shared/qr-code.component';
import { CompraCheckout } from '../../models';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe, FormsModule, QrCodeComponent],
  template: `
    <div class="container page-wrap animate-in">
      <a routerLink="/cartelera" class="back-link">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        Volver a cartelera
      </a>

      <div class="page-header">
        <span class="section-label">Pago</span>
        <h1 class="page-title">Completa tu compra</h1>
        <p class="page-subtitle">Tus butacas están apartadas por {{ minutosApartado }} minutos.</p>
      </div>

      @if (error) { <div class="alert error">{{ error }}</div> }
      @if (exito) { <div class="alert success">{{ exito }}</div> }

      @if (cargando) {
        <div class="loading-state"><div class="spinner"></div><span>Cargando checkout…</span></div>
      } @else if (checkout?.expirada || !checkout?.pagable) {
        <div class="checkout-expired admin-card">
          <span class="empty-kicker">Tiempo agotado</span>
          <h3>Tu apartado expiró</h3>
          <p>Las butacas fueron liberadas. Puedes elegir nuevamente desde la cartelera.</p>
          <a routerLink="/cartelera" class="btn-primary">Ir a cartelera</a>
        </div>
      } @else if (checkout) {
        <div class="checkout-layout">
          <section class="checkout-summary admin-card">
            <div class="checkout-timer" [class.checkout-timer--urgent]="segundosRestantes <= 60">
              <span class="checkout-timer__label">Tiempo restante</span>
              <strong class="checkout-timer__value">{{ textoTimer }}</strong>
            </div>

            <h2>{{ checkout.nombrePelicula || 'Tu función' }}</h2>
            <p class="checkout-funcion">{{ checkout.fechaHoraFuncion | date:'fullDate' }} · {{ checkout.fechaHoraFuncion | date:'shortTime' }}</p>

            <ul class="checkout-seats">
              @for (e of checkout.entradas; track e.idReserva) {
                <li>
                  <span>Fila {{ e.fila || '?' }} · Asiento {{ e.numero || e.idAsiento }}</span>
                </li>
              }
            </ul>

            <div class="checkout-total-row">
              <span>{{ checkout.cantidadEntradas }} {{ checkout.cantidadEntradas === 1 ? 'entrada' : 'entradas' }}</span>
              <strong>{{ checkout.precioTotalCompra | currency:'PEN':'S/ ' }}</strong>
            </div>
          </section>

          <section class="checkout-payment admin-card">
            <h3>Método de pago</h3>
            <div class="payment-methods">
              @for (m of metodos; track m.id) {
                <button
                  type="button"
                  class="payment-method"
                  [class.payment-method--active]="metodo === m.id"
                  (click)="seleccionarMetodo(m.id)">
                  <strong>{{ m.label }}</strong>
                  <span>{{ m.hint }}</span>
                </button>
              }
            </div>

            @if (metodo === 'TARJETA') {
              <div class="payment-form">
                <label>Titular</label>
                <input type="text" [(ngModel)]="titularTarjeta" placeholder="Como aparece en la tarjeta" />
                <label>Número de tarjeta</label>
                <input
                  type="text"
                  [ngModel]="numeroTarjeta"
                  (ngModelChange)="actualizarNumeroTarjeta($event)"
                  maxlength="19"
                  inputmode="numeric"
                  placeholder="4242 4242 4242 4242" />
                <div class="payment-form__row">
                  <div>
                    <label>Vencimiento</label>
                    <input
                      type="text"
                      [ngModel]="vencimiento"
                      (ngModelChange)="actualizarVencimiento($event)"
                      maxlength="5"
                      inputmode="numeric"
                      placeholder="MM/AA"
                      autocomplete="cc-exp" />
                  </div>
                  <div>
                    <label>CVV</label>
                    <input
                      type="password"
                      [ngModel]="cvv"
                      (ngModelChange)="actualizarCvv($event)"
                      maxlength="3"
                      inputmode="numeric"
                      placeholder="123"
                      autocomplete="cc-csc" />
                  </div>
                </div>
              </div>
            }

            @if (metodo === 'YAPE') {
              <div class="payment-form payment-form--yape">
                <p class="payment-yape__hint">Escanea este código desde tu app Yape para simular el pago.</p>
                <div class="payment-yape__qr">
                  <app-qr-code
                    [payload]="qrYape"
                    alt="QR de pago Yape simulado" />
                </div>
                <p class="payment-yape__amount">
                  Monto: <strong>{{ checkout.precioTotalCompra | currency:'PEN':'S/ ' }}</strong>
                </p>
                <p class="payment-note">Simulación académica: no se realizará un cargo real.</p>
              </div>
            }

            <button
              type="button"
              class="btn-primary btn-pay"
              [disabled]="procesando || !formularioValido"
              (click)="pagar()">
              {{ procesando ? 'Procesando pago…' : 'Pagar ' + (checkout.precioTotalCompra | currency:'PEN':'S/ ') }}
            </button>

            <p class="checkout-disclaimer">Pasarela simulada para demostración académica. Lista para integrar Mercado Pago o Niubiz.</p>
          </section>
        </div>
      }
    </div>
  `,
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly reservaService = inject(ReservaService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly minutosApartado = MINUTOS_APARTADO;
  readonly metodos = METODOS_PAGO;

  checkout: CompraCheckout | null = null;
  metodo: MetodoPago = 'TARJETA';
  titularTarjeta = '';
  numeroTarjeta = '';
  vencimiento = '';
  cvv = '';
  segundosRestantes = 0;
  cargando = true;
  procesando = false;
  error = '';
  exito = '';

  private timerId?: number;
  private idCompra = '';

  get textoTimer(): string {
    const m = Math.floor(this.segundosRestantes / 60);
    const s = this.segundosRestantes % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  get qrYape(): string {
    if (!this.checkout) return '';
    return payloadQrYape(this.idCompra, this.checkout.precioTotalCompra);
  }

  get formularioValido(): boolean {
    if (!this.checkout?.pagable) return false;
    if (this.metodo === 'TARJETA') {
      return (
        this.titularTarjeta.trim().length >= 3 &&
        this.numeroTarjeta.replace(/\s/g, '').length >= 15 &&
        this.vencimientoValido &&
        this.cvv.length === 3
      );
    }
    if (this.metodo === 'YAPE') {
      return !!this.qrYape;
    }
    return false;
  }

  private get vencimientoValido(): boolean {
    const coincidencia = /^(\d{2})\/(\d{2})$/.exec(this.vencimiento.trim());
    if (!coincidencia) return false;

    const mes = Number(coincidencia[1]);
    if (mes < 1 || mes > 12) return false;

    const anio = 2000 + Number(coincidencia[2]);
    const hoy = new Date();
    const vence = new Date(anio, mes, 0, 23, 59, 59);
    return vence >= new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  }

  ngOnInit(): void {
    this.idCompra = this.route.snapshot.paramMap.get('idCompra') ?? '';
    if (!this.idCompra) {
      this.error = 'Compra no válida';
      this.cargando = false;
      refrescarVista(this.cdr);
      return;
    }
    this.cargarCheckout();
  }

  ngOnDestroy(): void {
    if (this.timerId) window.clearInterval(this.timerId);
  }

  seleccionarMetodo(metodo: MetodoPago): void {
    this.metodo = metodo;
    refrescarVista(this.cdr);
  }

  actualizarNumeroTarjeta(valor: string): void {
    const digitos = valor.replace(/\D/g, '').slice(0, 16);
    this.numeroTarjeta = digitos.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
    refrescarVista(this.cdr);
  }

  actualizarVencimiento(valor: string): void {
    const digitos = valor.replace(/\D/g, '').slice(0, 4);
    this.vencimiento =
      digitos.length <= 2 ? digitos : `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
    refrescarVista(this.cdr);
  }

  actualizarCvv(valor: string): void {
    this.cvv = valor.replace(/\D/g, '').slice(0, 3);
    refrescarVista(this.cdr);
  }

  pagar(): void {
    if (!this.checkout?.pagable || this.procesando) return;

    this.procesando = true;
    this.error = '';
    refrescarVista(this.cdr);

    setTimeout(() => {
      this.reservaService.pagarCompra(this.idCompra, { metodoPago: this.metodo }).subscribe({
        next: () => {
          this.procesando = false;
          this.exito = '¡Pago confirmado! Te llevamos a Mis reservas con tu QR de ingreso…';
          refrescarVista(this.cdr);
          setTimeout(() => this.router.navigate(['/mis-reservas']), 2200);
        },
        error: (err) => {
          this.procesando = false;
          this.error = err.error?.mensaje ?? err.error?.message ?? 'No se pudo procesar el pago';
          this.cargarCheckout();
        }
      });
    }, this.metodo === 'TARJETA' ? 1800 : 1400);
  }

  private cargarCheckout(): void {
    this.reservaService.obtenerCheckout(this.idCompra).subscribe({
      next: (data) => {
        this.checkout = data;
        this.segundosRestantes = data.segundosRestantes;
        this.cargando = false;
        this.iniciarTimer();
        refrescarVista(this.cdr);
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje ?? err.error?.message ?? 'No se pudo cargar el checkout';
        refrescarVista(this.cdr);
      }
    });
  }

  private iniciarTimer(): void {
    if (this.timerId) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => {
      if (this.segundosRestantes <= 0) {
        if (this.timerId) window.clearInterval(this.timerId);
        this.cargarCheckout();
        return;
      }
      this.segundosRestantes -= 1;
      refrescarVista(this.cdr);
    }, 1000);
  }
}