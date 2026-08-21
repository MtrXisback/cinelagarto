import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  SimpleChanges
} from '@angular/core';
import QRCode from 'qrcode';
import { refrescarVista } from '../core/utils/cdr.util';

@Component({
  selector: 'app-qr-code',
  standalone: true,
  template: `
    @if (dataUrl) {
      <img [src]="dataUrl" [alt]="alt" class="qr-image" [class.qr-image--muted]="muted" />
    } @else if (generando) {
      <div class="qr-placeholder">Generando QR…</div>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      justify-content: center;
    }

    .qr-image {
      width: 180px;
      height: 180px;
      border: 1px solid var(--border);
      background: #fff;
      padding: 0.35rem;
    }

    .qr-image--muted {
      opacity: 0.45;
      filter: grayscale(0.35);
    }

    .qr-placeholder {
      width: 180px;
      height: 180px;
      display: grid;
      place-items: center;
      font-size: 0.75rem;
      color: var(--text-muted);
      border: 1px dashed var(--border);
    }
  `
})
export class QrCodeComponent implements OnChanges {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) payload = '';
  @Input() alt = 'Código QR de entrada';
  @Input() muted = false;

  dataUrl = '';
  generando = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['payload']) {
      void this.generar();
    }
  }

  private async generar(): Promise<void> {
    if (!this.payload) {
      this.dataUrl = '';
      refrescarVista(this.cdr);
      return;
    }

    this.generando = true;
    refrescarVista(this.cdr);

    try {
      this.dataUrl = await QRCode.toDataURL(this.payload, {
        width: 360,
        margin: 1,
        errorCorrectionLevel: 'M'
      });
    } catch {
      this.dataUrl = '';
    } finally {
      this.generando = false;
      refrescarVista(this.cdr);
    }
  }
}