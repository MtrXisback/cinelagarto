import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  OnInit
} from '@angular/core';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Html5Qrcode } from 'html5-qrcode';
import { ReservaService } from '../../core/services/reserva.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { extraerIdCompraDesdeQr } from '../../core/utils/qr-compra.util';
import { CompraValidacion } from '../../models';

@Component({
  selector: 'app-admin-control-acceso',
  standalone: true,
  imports: [DatePipe, CurrencyPipe, FormsModule],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Acceso</span>
        <h1>Control de acceso</h1>
        <p>Escanea el QR de la compra para admitir entradas y evitar reutilización.</p>
      </div>

      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="acceso-layout">
        <section class="admin-card acceso-scanner">
          <div class="acceso-scanner__toolbar">
            <span class="badge" [class.success]="escaneando"> {{ escaneando ? 'Escáner activo' : 'Escáner detenido' }} </span>
            <button type="button" class="btn-admin-ghost btn-admin-ghost--sm" (click)="alternarEscanner()">
              {{ escaneando ? 'Detener cámara' : 'Iniciar cámara' }}
            </button>
          </div>

          <div id="qr-reader" class="qr-reader"></div>

          <div class="acceso-manual">
            <label for="codigo-manual">Código manual</label>
            <div class="acceso-manual__row">
              <input
                id="codigo-manual"
                type="text"
                [(ngModel)]="codigoManual"
                placeholder="LAGARTO:uuid o UUID de compra"
                (keyup.enter)="validarManual()" />
              <button type="button" class="btn-admin-primary" (click)="validarManual()" [disabled]="procesando || !codigoManual.trim()">
                Validar
              </button>
            </div>
          </div>
        </section>

        <section class="admin-card acceso-resultado" [class.acceso-resultado--ok]="esExito" [class.acceso-resultado--fail]="esRechazo">
          @if (procesando) {
            <div class="acceso-resultado__pending">
              <div class="loading-state"><div class="spinner"></div></div>
              <p class="acceso-resultado__hint">Validando compra…</p>
            </div>
          } @else if (!ultimoResultado) {
            <div class="acceso-resultado__empty">
              <span class="empty-kicker">Listo para escanear</span>
              <h3>Enfoca el QR del cliente</h3>
              <p>Al detectar un código válido, la entrada se marcará como utilizada automáticamente.</p>
            </div>
          } @else {
            <div class="acceso-resultado__body">
              <div class="acceso-resultado__status">
                <span class="acceso-resultado__icon">{{ esExito ? '✓' : '✕' }}</span>
                <div class="acceso-resultado__status-copy">
                  <h3>{{ tituloResultado }}</h3>
                  <p>{{ ultimoResultado.mensaje }}</p>
                </div>
              </div>

              <div class="acceso-resultado__grid">
              <div>
                <span class="label">Cliente</span>
                <strong>{{ ultimoResultado.nombreCliente }}</strong>
                <div class="cell-sub">{{ ultimoResultado.emailCliente || '—' }}</div>
              </div>
              <div>
                <span class="label">Película</span>
                <strong>{{ ultimoResultado.nombrePelicula || '—' }}</strong>
              </div>
              <div>
                <span class="label">Función</span>
                <strong>{{ ultimoResultado.fechaHoraFuncion | date:'medium' }}</strong>
              </div>
              <div>
                <span class="label">Entradas</span>
                <strong>{{ ultimoResultado.cantidadEntradas }}</strong>
              </div>
              <div>
                <span class="label">Total</span>
                <strong>{{ ultimoResultado.precioTotalCompra | currency:'PEN':'S/ ' }}</strong>
              </div>
              <div>
                <span class="label">Referencia</span>
                <strong class="cell-mono">{{ ultimoResultado.idCompra }}</strong>
              </div>
            </div>

              <div class="acceso-entradas-wrap">
                <span class="acceso-entradas__title">Butacas de la compra</span>
                <ul class="acceso-entradas">
                  @for (entrada of ultimoResultado.entradas; track entrada.idReserva) {
                    <li>
                      <span>Fila {{ entrada.fila || '?' }} · Asiento {{ entrada.numero || entrada.idAsiento }}</span>
                      <span
                        class="badge"
                        [class.success]="entrada.estado === 'VALIDADA'"
                        [class.danger]="entrada.estado === 'CANCELADA'">
                        {{ entrada.estado }}
                      </span>
                    </li>
                  }
                </ul>
              </div>
            </div>
          }
        </section>
      </div>
    </div>
  `,
  styleUrls: ['./admin-shared.scss', './admin-control-acceso.component.scss']
})
export class AdminControlAccesoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly reservaService = inject(ReservaService);
  private readonly cdr = inject(ChangeDetectorRef);

  escaneando = false;
  procesando = false;
  error = '';
  codigoManual = '';
  ultimoResultado: CompraValidacion | null = null;
  esExito = false;
  esRechazo = false;

  private scanner: Html5Qrcode | null = null;
  private ultimoCodigo = '';
  private ultimoEscaneoMs = 0;

  get tituloResultado(): string {
    if (!this.ultimoResultado) return '';
    if (this.ultimoResultado.resultado === 'ADMITIDA') return 'Entrada admitida';
    if (this.ultimoResultado.resultado === 'ADMISIBLE') return 'Compra válida';
    if (this.ultimoResultado.resultado === 'YA_UTILIZADA') return 'Ya utilizada';
    if (this.ultimoResultado.resultado === 'CANCELADA') return 'Compra cancelada';
    return 'Compra no encontrada';
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
  }

  ngAfterViewInit(): void {
    void this.iniciarEscanner();
  }

  ngOnDestroy(): void {
    void this.detenerEscanner();
  }

  alternarEscanner(): void {
    if (this.escaneando) {
      void this.detenerEscanner();
      return;
    }
    void this.iniciarEscanner();
  }

  validarManual(): void {
    const idCompra = extraerIdCompraDesdeQr(this.codigoManual);
    if (!idCompra) {
      this.error = 'Código inválido. Usa LAGARTO:uuid o el UUID de la compra.';
      refrescarVista(this.cdr);
      return;
    }
    void this.procesarCodigo(idCompra);
  }

  private async iniciarEscanner(): Promise<void> {
    if (this.escaneando) return;

    try {
      this.scanner = new Html5Qrcode('qr-reader');
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: { width: 260, height: 260 } },
        (texto) => void this.onCodigoDetectado(texto),
        () => {}
      );
      this.escaneando = true;
      this.error = '';
      refrescarVista(this.cdr);
    } catch {
      this.error = 'No se pudo iniciar la cámara. Usa el código manual o revisa permisos del navegador.';
      this.escaneando = false;
      refrescarVista(this.cdr);
    }
  }

  private async detenerEscanner(): Promise<void> {
    if (!this.scanner) return;
    try {
      if (this.escaneando) {
        await this.scanner.stop();
      }
      this.scanner.clear();
    } catch {
      // ignore stop race
    }
    this.scanner = null;
    this.escaneando = false;
    refrescarVista(this.cdr);
  }

  private async onCodigoDetectado(texto: string): Promise<void> {
    const idCompra = extraerIdCompraDesdeQr(texto);
    if (!idCompra) return;

    const ahora = Date.now();
    if (idCompra === this.ultimoCodigo && ahora - this.ultimoEscaneoMs < 3500) {
      return;
    }

    this.ultimoCodigo = idCompra;
    this.ultimoEscaneoMs = ahora;
    await this.procesarCodigo(idCompra);
  }

  private async procesarCodigo(idCompra: string): Promise<void> {
    if (this.procesando) return;

    this.procesando = true;
    this.error = '';
    refrescarVista(this.cdr);

    this.reservaService.validarCompra(idCompra).subscribe({
      next: (resultado) => {
        this.ultimoResultado = resultado;
        this.esExito = resultado.resultado === 'ADMITIDA';
        this.esRechazo = !this.esExito;
        this.procesando = false;
        refrescarVista(this.cdr);
      },
      error: (err) => {
        const mensaje = err.error?.mensaje ?? err.error?.message ?? 'No se pudo validar la compra';
        this.reservaService.consultarCompra(idCompra).subscribe({
          next: (consulta) => {
            this.ultimoResultado = consulta;
            this.esExito = false;
            this.esRechazo = true;
            this.error = mensaje;
            this.procesando = false;
            refrescarVista(this.cdr);
          },
          error: () => {
            this.ultimoResultado = {
              idCompra,
              resultado: 'NO_ENCONTRADA',
              admisible: false,
              mensaje,
              nombreCliente: '—',
              cantidadEntradas: 0,
              precioTotalCompra: 0,
              idFuncion: 0,
              entradas: []
            };
            this.esExito = false;
            this.esRechazo = true;
            this.error = mensaje;
            this.procesando = false;
            refrescarVista(this.cdr);
          }
        });
      }
    });
  }
}