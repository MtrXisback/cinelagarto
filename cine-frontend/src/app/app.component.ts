import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, fromEvent, map, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from './core/services/auth.service';
import { irAlCatalogo, irAlInicio } from './core/utils/scroll.util';
import { BRAND_LOGO_ON_DARK, BRAND_LOGO_ON_LIGHT } from './shared/brand';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell" [class.app-shell--admin]="esAdmin()">
      @if (!esAdmin()) {
        <header
          class="site-header"
          [class.site-header--overlay]="navOverlay()"
          [class.site-header--solid]="navSolid()">
          <div class="site-header__inner">
            <a
              href="/cartelera"
              routerLink="/cartelera"
              class="site-brand"
              aria-label="Cine Lagarto, inicio"
              (click)="irAlInicioPagina($event)"
            >
              <img [src]="brandLogo()" alt="" class="site-brand__logo" />
              <span class="site-brand__name">Cine Lagarto</span>
            </a>

            <nav class="site-nav">
              <a
                href="/cartelera#catalogo"
                routerLink="/cartelera"
                routerLinkActive="nav-active"
                [routerLinkActiveOptions]="{ exact: false }"
                class="nav-link"
                (click)="irACartelera($event)"
              >Cartelera</a>
              @if (auth.estaLogueado()) {
                @if (auth.esAdmin()) {
                  <a routerLink="/admin" routerLinkActive="nav-active" class="nav-link">Panel admin</a>
                } @else {
                  <a routerLink="/mis-reservas" routerLinkActive="nav-active" class="nav-link">Mis reservas</a>
                }
                <button type="button" class="nav-link" (click)="auth.logout()">Salir</button>
              } @else {
                <a routerLink="/login" routerLinkActive="nav-active" class="nav-link">Ingresar</a>
                <a routerLink="/registro" class="site-cta">Registrarse</a>
              }
            </nav>

            <nav class="site-nav-mobile" aria-label="Navegación móvil">
              <a
                href="/cartelera#catalogo"
                routerLink="/cartelera"
                class="nav-link"
                (click)="irACartelera($event)">Cartelera</a>
              @if (auth.estaLogueado()) {
                @if (auth.esAdmin()) {
                  <a routerLink="/admin" class="nav-link">Admin</a>
                } @else {
                  <a routerLink="/mis-reservas" class="nav-link">Reservas</a>
                }
                <button type="button" class="nav-link" (click)="auth.logout()">Salir</button>
              } @else {
                <a routerLink="/login" class="nav-link">Ingresar</a>
              }
            </nav>
          </div>
        </header>
      }

      <main class="app-main" [class.app-main--offset]="!esCartelera() && !esAdmin()">
        <router-outlet />
      </main>

      @if (!esCartelera() && !esAdmin()) {
        <footer class="site-footer">
          <div class="site-footer__inner">
            <div class="site-footer__grid">
              <div>
                <span class="site-footer__wordmark">Cine Lagarto</span>
                <p class="site-footer__copy">
                  Cartelera curada y reserva digital. Buen cine, sin prisa.
                </p>
              </div>
              <div class="site-footer__links">
                <a routerLink="/cartelera" class="footer-link">Cartelera</a>
                @if (auth.estaLogueado() && !auth.esAdmin()) {
                  <a routerLink="/mis-reservas" class="footer-link">Mis reservas</a>
                }
                @if (auth.estaLogueado() && auth.esAdmin()) {
                  <a routerLink="/admin" class="footer-link">Panel admin</a>
                }
              </div>
              <div class="site-footer__links">
                @if (auth.estaLogueado()) {
                  <button type="button" class="footer-link footer-link--btn" (click)="auth.logout()">
                    Salir
                  </button>
                } @else {
                  <a routerLink="/login" class="footer-link">Ingresar</a>
                  <a routerLink="/registro" class="footer-link">Registrarse</a>
                }
              </div>
            </div>
            <div class="site-footer__bottom">
              <span>© 2026 Cine Lagarto · Lima, Perú</span>
            </div>
          </div>
        </footer>
      }
    </div>
  `,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  readonly brandLogo = () =>
    this.navOverlay() ? BRAND_LOGO_ON_DARK : BRAND_LOGO_ON_LIGHT;

  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly scrollY = signal(0);

  readonly esCartelera = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.rutaEsCartelera()),
      startWith(this.rutaEsCartelera())
    ),
    { initialValue: this.rutaEsCartelera() }
  );

  readonly esAdmin = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => this.rutaEsAdmin()),
      startWith(this.rutaEsAdmin())
    ),
    { initialValue: this.rutaEsAdmin() }
  );

  private readonly navScrollThreshold = () =>
    Math.min(window.innerHeight * 0.12, 120);

  /** Navbar flotando sobre el hero — totalmente transparente */
  readonly navOverlay = () =>
    this.esCartelera() && this.scrollY() < this.navScrollThreshold();

  /** Navbar con fondo sólido */
  readonly navSolid = () =>
    !this.esCartelera() || this.scrollY() >= this.navScrollThreshold();

  constructor() {
    fromEvent(window, 'scroll', { passive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.scrollY.set(window.scrollY));
  }

  private rutaEsCartelera(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/cartelera' || path === '/';
  }

  private rutaEsAdmin(): boolean {
    const path = this.router.url.split('?')[0].split('#')[0];
    return path === '/admin' || path.startsWith('/admin/');
  }

  irAlInicioPagina(event: Event): void {
    event.preventDefault();

    if (this.esCartelera()) {
      irAlInicio();
      return;
    }

    this.router.navigate(['/cartelera']).then(() => {
      requestAnimationFrame(() => irAlInicio());
    });
  }

  irACartelera(event: Event): void {
    event.preventDefault();

    if (this.esCartelera()) {
      irAlCatalogo();
      return;
    }

    this.router.navigate(['/cartelera'], { fragment: 'catalogo' }).then(() => {
      requestAnimationFrame(() => irAlCatalogo());
    });
  }
}