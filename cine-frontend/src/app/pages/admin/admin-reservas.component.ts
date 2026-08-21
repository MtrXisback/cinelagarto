import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { DatePipe, CurrencyPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { CineService } from '../../core/services/cine.service';
import { FuncionService } from '../../core/services/funcion.service';
import { PeliculaService } from '../../core/services/pelicula.service';
import { ReservaService } from '../../core/services/reserva.service';
import { SalaService } from '../../core/services/sala.service';
import { alFinalizarRefresco, refrescarVista } from '../../core/utils/cdr.util';
import { Cine, Funcion, Pelicula, Reserva, Sala } from '../../models';
import { PaginacionAdmin } from './admin-pagination.util';
import { AdminTablePaginationComponent } from './admin-table-pagination.component';

@Component({
  selector: 'app-admin-reservas',
  standalone: true,
  imports: [DatePipe, CurrencyPipe, SlicePipe, FormsModule, AdminTablePaginationComponent],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Reservas</span>
        <h1>Gestión de reservas</h1>
        <p>Consulta y administra reservas por sede, función y estado.</p>
      </div>

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="admin-toolbar">
        <span class="badge">{{ reservasFiltradas.length }} de {{ reservas.length }} reservas</span>
        <span class="badge success">{{ confirmadasFiltradas }} confirmadas</span>
        <span class="badge danger">{{ canceladasFiltradas }} canceladas</span>
      </div>

      <div class="admin-filters">
        <div class="admin-filters__group admin-filters__group--wide">
          <label for="filtro-busqueda-res">Buscar cliente</label>
          <input
            id="filtro-busqueda-res"
            type="search"
            [(ngModel)]="filtroBusqueda"
            (ngModelChange)="aplicarFiltros()"
            placeholder="Nombre o email..." />
        </div>
        <div class="admin-filters__group">
          <label for="filtro-cine-res">Sede</label>
          <select id="filtro-cine-res" [(ngModel)]="filtroCine" (ngModelChange)="aplicarFiltros()">
            <option [ngValue]="null">Todas las sedes</option>
            @for (c of cines; track c.idCine) {
              <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
            }
          </select>
        </div>
        <div class="admin-filters__group admin-filters__group--wide">
          <label for="filtro-peli-res">Película</label>
          <select id="filtro-peli-res" [(ngModel)]="filtroPeli" (ngModelChange)="aplicarFiltros()">
            <option [ngValue]="null">Todas las películas</option>
            @for (p of peliculas; track p.idPeli) {
              <option [ngValue]="p.idPeli">{{ p.nombrePeli }}</option>
            }
          </select>
        </div>
        <div class="admin-filters__group">
          <label for="filtro-estado-res">Estado</label>
          <select id="filtro-estado-res" [(ngModel)]="filtroEstado" (ngModelChange)="aplicarFiltros()">
            <option value="">Todos</option>
            <option value="CONFIRMADA">CONFIRMADA</option>
            <option value="VALIDADA">VALIDADA</option>
            <option value="CANCELADA">CANCELADA</option>
            <option value="PENDIENTE">PENDIENTE</option>
          </select>
        </div>
        <div class="admin-filters__actions">
          <button type="button" class="btn-admin-ghost btn-admin-ghost--sm" (click)="limpiarFiltros()">Limpiar</button>
        </div>
      </div>

      @if (cargando) {
        <div class="loading-state"><div class="spinner"></div></div>
      } @else if (reservas.length === 0) {
        <div class="empty-state">
          <h3>Sin reservas</h3>
          <p>Aún no hay reservas registradas en el sistema.</p>
        </div>
      } @else if (reservasFiltradas.length === 0) {
        <div class="empty-state">
          <h3>Sin coincidencias</h3>
          <p>No hay reservas con los filtros seleccionados.</p>
        </div>
      } @else {
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(reservasFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(reservasFiltradas.length)"
            [rangoFin]="pag.rangoFin(reservasFiltradas.length)"
            [total]="reservasFiltradas.length"
            etiqueta="reservas"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Compra</th>
                <th>Cliente</th>
                <th>Función</th>
                <th>Sede</th>
                <th>Asiento</th>
                <th>Fecha reserva</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (r of reservasPagina; track r.idReserva) {
                <tr>
                  <td>{{ r.idReserva }}</td>
                  <td>
                    @if (r.idCompra) {
                      <span class="cell-mono" [title]="r.idCompra">{{ r.idCompra | slice:0:8 }}…</span>
                    } @else {
                      <span class="cell-sub">—</span>
                    }
                  </td>
                  <td>
                    <strong>{{ r.nombreCliente }}</strong>
                    <div class="cell-sub">{{ r.emailCliente || '—' }}</div>
                  </td>
                  <td>{{ descripcionFuncion(r.idFuncion) }}</td>
                  <td>{{ sedeDeFuncion(r.idFuncion) }}</td>
                  <td>{{ etiquetaAsiento(r.idAsiento) }}</td>
                  <td>{{ r.fechaReserva | date:'short' }}</td>
                  <td>{{ r.precioTotal | currency:'PEN':'S/ ' }}</td>
                  <td>
                    <span class="badge" [class.success]="r.estado === 'CONFIRMADA'" [class.validada]="r.estado === 'VALIDADA'" [class.danger]="r.estado === 'CANCELADA'">
                      {{ r.estado }}
                    </span>
                  </td>
                  <td>
                    @if (r.estado === 'CONFIRMADA') {
                      <button type="button" class="btn-icon edit" (click)="cancelar(r)" [disabled]="procesando === r.idReserva">
                        Cancelar
                      </button>
                    }
                    <button type="button" class="btn-icon delete" (click)="eliminar(r)" [disabled]="procesando === r.idReserva">
                      Eliminar
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <app-admin-table-pagination
            posicion="bottom"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(reservasFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(reservasFiltradas.length)"
            [rangoFin]="pag.rangoFin(reservasFiltradas.length)"
            [total]="reservasFiltradas.length"
            etiqueta="reservas"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminReservasComponent implements OnInit {
  private readonly reservaService = inject(ReservaService);
  private readonly funcionService = inject(FuncionService);
  private readonly peliculaService = inject(PeliculaService);
  private readonly salaService = inject(SalaService);
  private readonly cineService = inject(CineService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pag = new PaginacionAdmin();

  reservas: Reserva[] = [];
  funciones: Funcion[] = [];
  peliculas: Pelicula[] = [];
  salas: Sala[] = [];
  cines: Cine[] = [];
  cargando = true;
  procesando: number | null = null;
  mensaje = '';
  error = '';

  filtroBusqueda = '';
  filtroCine: number | null = null;
  filtroPeli: number | null = null;
  filtroEstado = '';

  get reservasFiltradas(): Reserva[] {
    const q = this.filtroBusqueda.trim().toLowerCase();
    return this.reservas
      .filter((r) => {
        if (q) {
          const coincide =
            r.nombreCliente?.toLowerCase().includes(q) ||
            r.emailCliente?.toLowerCase().includes(q) ||
            r.documentoCliente?.toLowerCase().includes(q);
          if (!coincide) return false;
        }
        if (this.filtroEstado && r.estado !== this.filtroEstado) return false;
        const funcion = this.funciones.find((f) => f.idFuncion === r.idFuncion);
        if (!funcion) return this.filtroCine == null && this.filtroPeli == null;
        if (this.filtroPeli != null && funcion.idPeli !== this.filtroPeli) return false;
        if (this.filtroCine != null) {
          const sala = this.salas.find((s) => s.idSala === funcion.idSala);
          if (sala?.idCine !== this.filtroCine) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.fechaReserva ?? 0).getTime() - new Date(a.fechaReserva ?? 0).getTime());
  }

  get reservasPagina(): Reserva[] {
    return this.pag.paginar(this.reservasFiltradas);
  }

  get confirmadasFiltradas(): number {
    return this.reservasFiltradas.filter((r) => r.estado === 'CONFIRMADA').length;
  }

  get canceladasFiltradas(): number {
    return this.reservasFiltradas.filter((r) => r.estado === 'CANCELADA').length;
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    refrescarVista(this.cdr);
    forkJoin({
      reservas: this.reservaService.listar().pipe(catchError(() => of([] as Reserva[]))),
      funciones: this.funcionService.listar().pipe(catchError(() => of([] as Funcion[]))),
      peliculas: this.peliculaService.listar().pipe(catchError(() => of([] as Pelicula[]))),
      salas: this.salaService.listar().pipe(catchError(() => of([] as Sala[]))),
      cines: this.cineService.listar().pipe(catchError(() => of([] as Cine[])))
    })
      .pipe(alFinalizarRefresco(this.cdr))
      .subscribe({
        next: (data) => {
          this.reservas = data.reservas;
          this.funciones = data.funciones;
          this.peliculas = data.peliculas;
          this.salas = data.salas;
          this.cines = data.cines;
          this.pag.ajustar(this.reservasFiltradas.length);
          this.cargando = false;
          refrescarVista(this.cdr);
        },
        error: () => {
          this.error = 'No se pudieron cargar las reservas';
          this.cargando = false;
          refrescarVista(this.cdr);
        }
      });
  }

  aplicarFiltros(): void {
    this.pag.reiniciar();
    refrescarVista(this.cdr);
  }

  limpiarFiltros(): void {
    this.filtroBusqueda = '';
    this.filtroCine = null;
    this.filtroPeli = null;
    this.filtroEstado = '';
    this.aplicarFiltros();
  }

  pagAnterior(): void {
    this.pag.anterior();
    refrescarVista(this.cdr);
  }

  pagSiguiente(): void {
    this.pag.siguiente(this.reservasFiltradas.length);
    refrescarVista(this.cdr);
  }

  descripcionFuncion(idFuncion: number): string {
    const funcion = this.funciones.find((f) => f.idFuncion === idFuncion);
    if (!funcion) return `#${idFuncion}`;
    const peli = this.peliculas.find((p) => p.idPeli === funcion.idPeli)?.nombrePeli ?? 'Película';
    const fecha = new Date(funcion.fechaHora);
    const fechaTxt = isNaN(fecha.getTime())
      ? funcion.fechaHora
      : fecha.toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `${peli} · ${fechaTxt}`;
  }

  sedeDeFuncion(idFuncion: number): string {
    const funcion = this.funciones.find((f) => f.idFuncion === idFuncion);
    if (!funcion) return '—';
    const sala = this.salas.find((s) => s.idSala === funcion.idSala);
    if (!sala) return '—';
    return this.cines.find((c) => c.idCine === sala.idCine)?.nombreCine?.replace('Cine Lagarto ', '') ?? '—';
  }

  etiquetaAsiento(idAsiento: number): string {
    return `#${idAsiento}`;
  }

  cancelar(r: Reserva): void {
    if (!r.idReserva || !confirm(`¿Cancelar reserva #${r.idReserva}?`)) return;
    this.procesando = r.idReserva;
    refrescarVista(this.cdr);
    this.reservaService.cancelar(r.idReserva).subscribe({
      next: () => {
        this.procesando = null;
        this.mensaje = 'Reserva cancelada';
        this.cargar();
      },
      error: (err) => {
        this.procesando = null;
        this.error = err.error?.mensaje ?? 'No se pudo cancelar';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminar(r: Reserva): void {
    if (!r.idReserva || !confirm(`¿Eliminar permanentemente la reserva #${r.idReserva}?`)) return;
    this.procesando = r.idReserva;
    refrescarVista(this.cdr);
    this.reservaService.eliminar(r.idReserva).subscribe({
      next: () => {
        this.procesando = null;
        this.mensaje = 'Reserva eliminada';
        this.cargar();
      },
      error: (err) => {
        this.procesando = null;
        this.error = err.error?.mensaje ?? 'No se pudo eliminar';
        refrescarVista(this.cdr);
      }
    });
  }
}