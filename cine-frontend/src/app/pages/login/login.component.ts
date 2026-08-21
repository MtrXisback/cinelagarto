import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { esFlujoReserva } from '../../core/utils/auth-redirect.util';
import { refrescarVista } from '../../core/utils/cdr.util';
import { BRAND_LOGO_ON_DARK } from '../../shared/brand';

@Component({
  selector: 'app-login',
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
          <h1>Bienvenido<br><span class="italic">de vuelta.</span></h1>
          <p>Ingresa para ver tus funciones, reservas y entradas en un solo lugar.</p>
        </div>
      </div>

      <div class="auth-panel form-panel">
        <div class="form-card animate-in">
          <div class="form-header">
            <h2>Iniciar sesión</h2>
            @if (reservando) {
              <p>Estás a un paso de tu butaca. Ingresa para continuar con la reserva.</p>
            } @else {
              <p>Accede con tu correo y contraseña.</p>
            }
          </div>

          @if (error) {
            <div class="alert error">{{ error }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="email">Correo electrónico</label>
              <input id="email" type="email" formControlName="email" placeholder="nombre@correo.com" />
            </div>
            <div class="form-group">
              <label for="password">Contraseña</label>
              <input id="password" type="password" formControlName="password" placeholder="••••••••" />
            </div>
            <button class="btn-primary" type="submit" [disabled]="form.invalid || cargando">
              {{ cargando ? 'Ingresando…' : 'Iniciar sesión' }}
            </button>
          </form>

          <p class="form-footer">
            ¿No tienes cuenta?
            <a [routerLink]="['/registro']" [queryParams]="queryReturnUrl">Crear una cuenta</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  readonly brandLogo = BRAND_LOGO_ON_DARK;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  error = '';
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
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.cargando = true;
    this.error = '';
    refrescarVista(this.cdr);

    this.auth.login(this.form.getRawValue() as { email: string; password: string }).subscribe({
      next: () => {
        this.cargando = false;
        refrescarVista(this.cdr);
        this.router.navigateByUrl(this.auth.rutaTrasLogin(this.returnUrl));
      },
      error: (err) => {
        this.cargando = false;
        this.error = err.error?.mensaje ?? 'Credenciales inválidas. Verifica tu email y contraseña.';
        refrescarVista(this.cdr);
      }
    });
  }
}