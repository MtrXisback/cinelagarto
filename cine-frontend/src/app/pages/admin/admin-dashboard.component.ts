import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, map, Observable, of, timeout } from 'rxjs';
import { PeliculaService } from '../../core/services/pelicula.service';
import { CineService } from '../../core/services/cine.service';
import { SalaService } from '../../core/services/sala.service';
import { AsientoService } from '../../core/services/asiento.service';
import { FuncionService } from '../../core/services/funcion.service';
import { ReservaService } from '../../core/services/reserva.service';
import { refrescarVista } from '../../core/utils/cdr.util';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Panel de control</span>
        <h1>Dashboard</h1>
        <p>Resumen general de Cine Lagarto.</p>
      </div>

      @if (cargando) {
        <div class="loading-state">
          <div class="spinner"></div>
          <span>Cargando estadísticas...</span>
        </div>
      } @else {
        @if (error) {
          <div class="alert error">{{ error }}</div>
        }
        @if (aviso) {
          <div class="alert warning">{{ aviso }}</div>
        }

        <div class="stat-grid">
          <div class="stat-card" [class.stat-card--muted]="fallos.peliculas">
            <div class="stat-value">{{ stats.peliculas }}</div>
            <div class="stat-label">Películas</div>
          </div>
          <div class="stat-card" [class.stat-card--muted]="fallos.cines">
            <div class="stat-value">{{ stats.cines }}</div>
            <div class="stat-label">Cines</div>
          </div>
          <div class="stat-card" [class.stat-card--muted]="fallos.salas">
            <div class="stat-value">{{ stats.salas }}</div>
            <div class="stat-label">Salas</div>
          </div>
          <div class="stat-card" [class.stat-card--muted]="fallos.asientos">
            <div class="stat-value">{{ stats.asientos }}</div>
            <div class="stat-label">Asientos</div>
          </div>
          <div class="stat-card" [class.stat-card--muted]="fallos.funciones">
            <div class="stat-value">{{ stats.funciones }}</div>
            <div class="stat-label">Funciones</div>
          </div>
          <div class="stat-card" [class.stat-card--muted]="fallos.reservas">
            <div class="stat-value">{{ stats.reservas }}</div>
            <div class="stat-label">Reservas</div>
          </div>
        </div>

        <div class="quick-links admin-card">
          <h3>Acciones rápidas</h3>
          <div class="quick-links__actions">
            <a routerLink="/admin/peliculas" class="btn-admin-ghost">Gestionar películas</a>
            <a routerLink="/admin/destacados" class="btn-admin-ghost">Curar carrusel</a>
            <a routerLink="/admin/infraestructura" class="btn-admin-ghost">Gestionar cines y salas</a>
            <a routerLink="/admin/funciones" class="btn-admin-ghost">Programar funciones</a>
            <a routerLink="/admin/reservas" class="btn-admin-ghost">Ver reservas</a>
            <a routerLink="/admin/control-acceso" class="btn-admin-ghost">Control de acceso</a>
          </div>
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminDashboardComponent implements OnInit {
  private readonly peliculaService = inject(PeliculaService);
  private readonly cineService = inject(CineService);
  private readonly salaService = inject(SalaService);
  private readonly asientoService = inject(AsientoService);
  private readonly funcionService = inject(FuncionService);
  private readonly reservaService = inject(ReservaService);
  private readonly cdr = inject(ChangeDetectorRef);

  cargando = true;
  error = '';
  aviso = '';
  stats = { peliculas: 0, cines: 0, salas: 0, asientos: 0, funciones: 0, reservas: 0 };
  fallos = { peliculas: false, cines: false, salas: false, asientos: false, funciones: false, reservas: false };

  ngOnInit(): void {
    refrescarVista(this.cdr);
    this.cargar();
  }

  private cargar(): void {
    this.cargando = true;
    this.error = '';
    this.aviso = '';
    refrescarVista(this.cdr);

    forkJoin({
      peliculas: this.contar('peliculas', this.peliculaService.listar()),
      cines: this.contar('cines', this.cineService.listar()),
      salas: this.contar('salas', this.salaService.listar()),
      asientos: this.contar('asientos', this.asientoService.listar()),
      funciones: this.contar('funciones', this.funcionService.listar()),
      reservas: this.contar('reservas', this.reservaService.listar())
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          refrescarVista(this.cdr);
        })
      )
      .subscribe({
        next: (data) => {
          this.stats = data;
          const totalFallos = Object.values(this.fallos).filter(Boolean).length;
          if (totalFallos === Object.keys(this.fallos).length) {
            this.error = 'No se pudieron cargar las estadísticas. Verifica que los microservicios estén activos.';
          } else if (totalFallos > 0) {
            this.aviso = 'Algunos servicios no respondieron; los totales marcados pueden estar incompletos.';
          }
          refrescarVista(this.cdr);
        },
        error: () => {
          this.error = 'No se pudieron cargar las estadísticas. Verifica que los microservicios estén activos.';
          refrescarVista(this.cdr);
        }
      });
  }

  private contar<K extends keyof typeof this.fallos>(clave: K, fuente: Observable<unknown[]>) {
    return fuente.pipe(
      timeout(12_000),
      map((items) => items.length),
      catchError(() => {
        this.fallos[clave] = true;
        refrescarVista(this.cdr);
        return of(0);
      })
    );
  }
}