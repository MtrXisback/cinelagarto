import { ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { BRAND_LOGO_ON_LIGHT } from '../../shared/brand';
import { navItemsParaRol } from './admin-nav.config';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-shell">
      <aside class="admin-sidebar">
        <div class="sidebar-header">
          <img [src]="brandLogo" alt="Cine Lagarto" class="sidebar-logo" />
          <span class="sidebar-badge">Administración</span>
          <h2>Cine Lagarto</h2>
          <p>Panel de gestión · {{ auth.nombreUsuario() }}</p>
        </div>

        <nav class="sidebar-nav">
          @for (item of navItems; track item.ruta) {
            <a
              [routerLink]="item.ruta"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: item.exact ?? false }">
              {{ item.label }}
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-footer__actions">
            <a routerLink="/cartelera" class="sidebar-footer__btn sidebar-footer__btn--site">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              <span>Volver al sitio</span>
            </a>
            <button type="button" class="sidebar-footer__btn sidebar-footer__btn--logout" (click)="auth.logout()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      <div class="admin-main">
        <router-outlet />
      </div>
    </div>
  `,
  styleUrl: './admin-layout.component.scss'
})
export class AdminLayoutComponent {
  readonly auth = inject(AuthService);
  readonly brandLogo = BRAND_LOGO_ON_LIGHT;
  readonly navItems = navItemsParaRol(this.auth.sesion()?.rol);

  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => refrescarVista(this.cdr));
  }
}