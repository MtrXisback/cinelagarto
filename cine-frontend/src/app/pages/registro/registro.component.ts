import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { esFlujoReserva } from '../../core/utils/auth-redirect.util';
import { refrescarVista } from '../../core/utils/cdr.util';
import { BRAND_LOGO_ON_DARK } from '../../shared/brand';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-panel brand-panel">
        <video
          class="brand-panel__video"
          autoplay
          muted
          loop
          playsinline
          poster="/assets/hero/hero-poster.jpg">
          <source src="/assets/video/auth-ambient.mp4" type="video/mp4" />
        </video>
        <div class="brand-panel__shade" aria-hidden="true"></div>
        <div class="brand-panel-content">
          <img [src]="brandLogo" alt="Cine Lagarto" class="brand-logo" />
          <h1>Únete a<br><span class="italic">Cine Lagarto.</span></h1>
          <p>Crea tu cuenta y reserva tu butaca con la misma calma con la que eliges qué ver.</p>
        </div>
      </div>

      <div class="auth-panel form-panel">
        <div class="form-card animate-in">
          <div class="form-header">
            <h2>Crear cuenta</h2>
            @if (reservando) {
              <p>Crea tu cuenta y vuelve directo a elegir tu butaca.</p>
            } @else {
              <p>Unos datos bastan para empezar a reservar.</p>
            }
          </div>

          @if (error) {
            <div class="alert error">{{ error }}</div>
          }
          @if (exito) {
            <div class="alert success">{{ exito }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="nombre">Nombre completo</label>
              <input id="nombre" type="text" formControlName="nombre" placeholder="Juan Pérez García" />
            </div>
            <div class="form-group">
              <label for="email">Correo electrónico</label>
              <input id="email" type="email" formControlName="email" placeholder="nombre@correo.com" />
            </div>
            <div class="form-group">
              <label for="password">Contraseña</label>
              <input id="password" type="password" formControlName="password" placeholder="Mínimo 6 caracteres" />
            </div>
            <button class="btn-primary" type="submit" [disabled]="form.invalid || cargando">
              {{ cargando ? 'Registrando...' : 'Crear mi cuenta' }}
            </button>
          </form>

          <p class="form-footer">
            ¿Ya tienes cuenta?
            <a [routerLink]="['/login']" [queryParams]="queryReturnUrl">Iniciar sesión</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styleUrl: '../login/login.component.scss'
})
export class RegistroComponent implements OnInit {
  readonly brandLogo = BRAND_LOGO_ON_DARK;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  error = '';
  exito = '';
  cargando = false;
  returnUrl: string | null = null;
  reservando = false;

  get queryReturnUrl(): { returnUrl: string } | null {
    return this.returnUrl ? { returnUrl: this.returnUrl } : null;
  }

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.reservando = esFlujoReserva(this.returnUrl);
    refrescarVista(this.cdr);
  }

  form = this.fb.group({
    nombre: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.cargando = true;
    this.error = '';
    this.exito = '';
    refrescarVista(this.cdr);

    this.auth.registro(this.form.getRawValue() as { nombre: string; email: string; password: string }).subscribe({
      next: () => {
        this.cargando = false;
        this.exito = this.reservando
          ? 'Cuenta creada. Inicia sesión para terminar tu reserva…'
          : 'Cuenta creada. Te llevamos al inicio de sesión…';
        refrescarVista(this.cdr);
        setTimeout(() => {
          this.router.navigate(['/login'], {
            queryParams: this.returnUrl ? { returnUrl: this.returnUrl } : undefined
          });
        }, 2000);
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje ?? 'No se pudo completar el registro. Intenta con otro email.';
        refrescarVista(this.cdr);
      }
    });
  }
}