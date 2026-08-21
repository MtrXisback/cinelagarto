import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { CineService } from '../../core/services/cine.service';
import { FuncionService } from '../../core/services/funcion.service';
import { PeliculaService } from '../../core/services/pelicula.service';
import { SalaService } from '../../core/services/sala.service';
import { alFinalizarRefresco, refrescarVista } from '../../core/utils/cdr.util';
import { scrollA } from '../../core/utils/scroll.util';
import { Cine, Funcion, Pelicula, Sala } from '../../models';
import { PaginacionAdmin } from './admin-pagination.util';
import { AdminTablePaginationComponent } from './admin-table-pagination.component';

@Component({
  selector: 'app-admin-funciones',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe, CurrencyPipe, AdminTablePaginationComponent],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Programación</span>
        <h1>Funciones</h1>
        <p>Programa horarios de proyección para cada película y sede.</p>
      </div>

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="admin-toolbar">
        <span class="badge">{{ funcionesFiltradas.length }} de {{ funciones.length }} funciones</span>
        <button type="button" class="btn-admin-primary" (click)="nueva()">+ Nueva función</button>
      </div>

      @if (mostrarForm) {
        <div id="funcion-form-panel" class="form-panel" [class.form-panel--editing]="editando">
          <div class="form-panel__head">
            <h3>{{ editando ? 'Editar función' : 'Nueva función' }}</h3>
            <button type="button" class="btn-admin-ghost btn-admin-ghost--sm" (click)="mostrarForm = false">Cerrar</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="guardar()">
            <div class="form-grid">
              <div class="form-group">
                <label>Sede</label>
                <select [ngModel]="filtroCineForm" [ngModelOptions]="{standalone: true}" (ngModelChange)="cambiarCineForm($event)">
                  <option [ngValue]="null">Todas las sedes</option>
                  @for (c of cines; track c.idCine) {
                    <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Película</label>
                <select formControlName="idPeli">
                  <option [ngValue]="null" disabled>Seleccionar</option>
                  @for (p of peliculas; track p.idPeli) {
                    <option [ngValue]="p.idPeli">{{ p.nombrePeli }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Sala</label>
                <select formControlName="idSala">
                  <option [ngValue]="null" disabled>Seleccionar</option>
                  @for (s of salasParaFormulario; track s.idSala) {
                    <option [ngValue]="s.idSala">{{ etiquetaSala(s) }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Fecha y hora</label>
                <input type="datetime-local" formControlName="fechaHora" />
              </div>
              <div class="form-group">
                <label>Precio (S/)</label>
                <input type="number" step="0.01" formControlName="precio" />
              </div>
              <div class="form-group">
                <label>Estado</label>
                <select formControlName="estado">
                  <option value="ACTIVA">ACTIVA</option>
                  <option value="CANCELADA">CANCELADA</option>
                  <option value="COMPLETA">COMPLETA</option>
                </select>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn-admin-primary" [disabled]="form.invalid || guardando">Guardar</button>
              <button type="button" class="btn-admin-ghost" (click)="mostrarForm = false">Cancelar</button>
            </div>
          </form>
        </div>
      }

      <div class="admin-filters">
        <div class="admin-filters__group">
          <label for="filtro-cine-func">Sede</label>
          <select id="filtro-cine-func" [(ngModel)]="filtroCine" (ngModelChange)="aplicarFiltros()">
            <option [ngValue]="null">Todas las sedes</option>
            @for (c of cines; track c.idCine) {
              <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
            }
          </select>
        </div>
        <div class="admin-filters__group admin-filters__group--wide">
          <label for="filtro-peli-func">Película</label>
          <select id="filtro-peli-func" [(ngModel)]="filtroPeli" (ngModelChange)="aplicarFiltros()">
            <option [ngValue]="null">Todas las películas</option>
            @for (p of peliculas; track p.idPeli) {
              <option [ngValue]="p.idPeli">{{ p.nombrePeli }}</option>
            }
          </select>
        </div>
        <div class="admin-filters__group">
          <label for="filtro-estado-func">Estado</label>
          <select id="filtro-estado-func" [(ngModel)]="filtroEstado" (ngModelChange)="aplicarFiltros()">
            <option value="">Todos</option>
            <option value="ACTIVA">ACTIVA</option>
            <option value="CANCELADA">CANCELADA</option>
            <option value="COMPLETA">COMPLETA</option>
          </select>
        </div>
        <div class="admin-filters__group">
          <label for="filtro-fecha-func">Desde</label>
          <input id="filtro-fecha-func" type="date" [(ngModel)]="filtroDesde" (ngModelChange)="aplicarFiltros()" />
        </div>
        <div class="admin-filters__actions">
          <button type="button" class="btn-admin-ghost btn-admin-ghost--sm" (click)="limpiarFiltros()">Limpiar</button>
        </div>
      </div>

      @if (cargando) {
        <div class="loading-state"><div class="spinner"></div></div>
      } @else if (funciones.length === 0) {
        <div class="empty-state">
          <h3>Sin funciones</h3>
          <p>Programa la primera función de proyección.</p>
        </div>
      } @else if (funcionesFiltradas.length === 0) {
        <div class="empty-state">
          <h3>Sin coincidencias</h3>
          <p>No hay funciones con los filtros seleccionados.</p>
        </div>
      } @else {
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(funcionesFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(funcionesFiltradas.length)"
            [rangoFin]="pag.rangoFin(funcionesFiltradas.length)"
            [total]="funcionesFiltradas.length"
            etiqueta="funciones"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Película</th>
                <th>Sede</th>
                <th>Sala</th>
                <th>Fecha/Hora</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (f of funcionesPagina; track f.idFuncion) {
                <tr [class.fila-activa]="editando && editId === f.idFuncion">
                  <td>{{ f.idFuncion }}</td>
                  <td>{{ nombrePelicula(f.idPeli) }}</td>
                  <td>{{ nombreCineDeSala(f.idSala) }}</td>
                  <td>{{ nombreSala(f.idSala) }}</td>
                  <td>{{ f.fechaHora | date:'medium' }}</td>
                  <td>{{ f.precio | currency:'PEN':'S/ ' }}</td>
                  <td>
                    <span class="badge" [class.success]="f.estado === 'ACTIVA'" [class.danger]="f.estado === 'CANCELADA'">
                      {{ f.estado }}
                    </span>
                  </td>
                  <td>
                    <button type="button" class="btn-icon edit" (click)="editar(f)">Editar</button>
                    <button type="button" class="btn-icon delete" (click)="eliminar(f)">Eliminar</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <app-admin-table-pagination
            posicion="bottom"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(funcionesFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(funcionesFiltradas.length)"
            [rangoFin]="pag.rangoFin(funcionesFiltradas.length)"
            [total]="funcionesFiltradas.length"
            etiqueta="funciones"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminFuncionesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly funcionService = inject(FuncionService);
  private readonly peliculaService = inject(PeliculaService);
  private readonly salaService = inject(SalaService);
  private readonly cineService = inject(CineService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pag = new PaginacionAdmin();

  funciones: Funcion[] = [];
  peliculas: Pelicula[] = [];
  salas: Sala[] = [];
  cines: Cine[] = [];
  cargando = true;
  guardando = false;
  mostrarForm = false;
  editando = false;
  editId: number | null = null;
  mensaje = '';
  error = '';

  filtroCine: number | null = null;
  filtroPeli: number | null = null;
  filtroEstado = '';
  filtroDesde = '';
  filtroCineForm: number | null = null;

  form = this.fb.group({
    idPeli: [null as number | null, Validators.required],
    idSala: [null as number | null, Validators.required],
    fechaHora: ['', Validators.required],
    precio: [25, [Validators.required, Validators.min(0.01)]],
    estado: ['ACTIVA', Validators.required]
  });

  get funcionesFiltradas(): Funcion[] {
    return this.funciones
      .filter((f) => {
        if (this.filtroCine != null) {
          const sala = this.salas.find((s) => s.idSala === f.idSala);
          if (sala?.idCine !== this.filtroCine) return false;
        }
        if (this.filtroPeli != null && f.idPeli !== this.filtroPeli) return false;
        if (this.filtroEstado && f.estado !== this.filtroEstado) return false;
        if (this.filtroDesde) {
          const desde = new Date(`${this.filtroDesde}T00:00:00`);
          if (new Date(f.fechaHora) < desde) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.fechaHora).getTime() - new Date(a.fechaHora).getTime());
  }

  get funcionesPagina(): Funcion[] {
    return this.pag.paginar(this.funcionesFiltradas);
  }

  get salasParaFormulario(): Sala[] {
    if (this.filtroCineForm == null) return this.salas;
    return this.salas.filter((s) => s.idCine === this.filtroCineForm);
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
    forkJoin({
      funciones: this.funcionService.listar().pipe(catchError(() => of([] as Funcion[]))),
      peliculas: this.peliculaService.listar().pipe(catchError(() => of([] as Pelicula[]))),
      salas: this.salaService.listar().pipe(catchError(() => of([] as Sala[]))),
      cines: this.cineService.listar().pipe(catchError(() => of([] as Cine[])))
    })
      .pipe(alFinalizarRefresco(this.cdr))
      .subscribe({
        next: (data) => {
          this.funciones = data.funciones;
          this.peliculas = data.peliculas;
          this.salas = data.salas;
          this.cines = data.cines;
          this.pag.ajustar(this.funcionesFiltradas.length);
          this.cargando = false;
          refrescarVista(this.cdr);
        },
        error: () => {
          this.error = 'No se pudieron cargar las funciones';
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
    this.filtroCine = null;
    this.filtroPeli = null;
    this.filtroEstado = '';
    this.filtroDesde = '';
    this.aplicarFiltros();
  }

  pagAnterior(): void {
    this.pag.anterior();
    refrescarVista(this.cdr);
  }

  pagSiguiente(): void {
    this.pag.siguiente(this.funcionesFiltradas.length);
    refrescarVista(this.cdr);
  }

  nombrePelicula(id: number): string {
    return this.peliculas.find((p) => p.idPeli === id)?.nombrePeli ?? `#${id}`;
  }

  nombreSala(id: number): string {
    const sala = this.salas.find((s) => s.idSala === id);
    return sala ? `${sala.numSala} · ${sala.tipoPantalla}` : `#${id}`;
  }

  nombreCineDeSala(idSala: number): string {
    const sala = this.salas.find((s) => s.idSala === idSala);
    if (!sala) return '—';
    return this.cines.find((c) => c.idCine === sala.idCine)?.nombreCine?.replace('Cine Lagarto ', '') ?? '—';
  }

  etiquetaSala(s: Sala): string {
    const sede = this.cines.find((c) => c.idCine === s.idCine)?.nombreCine?.replace('Cine Lagarto ', '') ?? '';
    return `${s.numSala} · ${sede} · ${s.tipoPantalla}`;
  }

  cambiarCineForm(idCine: number | null): void {
    this.filtroCineForm = idCine;
    const salaActual = this.form.get('idSala')?.value;
    if (salaActual && !this.salasParaFormulario.some((s) => s.idSala === salaActual)) {
      this.form.patchValue({ idSala: null });
    }
    refrescarVista(this.cdr);
  }

  nueva(): void {
    this.editando = false;
    this.editId = null;
    this.filtroCineForm = this.filtroCine;
    this.form.reset({ precio: 25, estado: 'ACTIVA', idPeli: null, idSala: null });
    this.mostrarForm = true;
    this.abrirFormularioYScroll();
  }

  editar(f: Funcion): void {
    const indice = this.funcionesFiltradas.findIndex((item) => item.idFuncion === f.idFuncion);
    this.pag.irAPaginaDeIndice(indice);
    const sala = this.salas.find((s) => s.idSala === f.idSala);
    this.filtroCineForm = sala?.idCine ?? null;
    this.editando = true;
    this.editId = f.idFuncion ?? null;
    this.form.patchValue({
      idPeli: f.idPeli,
      idSala: f.idSala,
      fechaHora: this.aDatetimeLocal(f.fechaHora),
      precio: f.precio,
      estado: f.estado
    });
    this.mostrarForm = true;
    this.abrirFormularioYScroll();
  }

  guardar(): void {
    if (this.form.invalid) return;
    this.guardando = true;
    refrescarVista(this.cdr);
    const raw = this.form.getRawValue();
    const payload: Funcion = {
      idPeli: raw.idPeli!,
      idSala: raw.idSala!,
      fechaHora: this.aIsoDateTime(raw.fechaHora!),
      precio: Number(raw.precio),
      estado: raw.estado!,
      ...(this.editando && this.editId ? { idFuncion: this.editId } : {})
    };

    const op = this.editando
      ? this.funcionService.actualizar(payload)
      : this.funcionService.crear(payload);

    op.subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarForm = false;
        this.mensaje = 'Función guardada';
        this.recargarFunciones();
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'No se pudo guardar la función';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminar(f: Funcion): void {
    if (!f.idFuncion || !confirm('¿Eliminar esta función?')) return;
    this.funcionService.eliminar(f.idFuncion).subscribe({
      next: () => {
        this.mensaje = 'Función eliminada';
        this.recargarFunciones();
      },
      error: (err) => {
        this.error = err.error?.mensaje ?? 'No se pudo eliminar';
        refrescarVista(this.cdr);
      }
    });
  }

  private recargarFunciones(): void {
    this.funcionService
      .listar()
      .pipe(alFinalizarRefresco(this.cdr))
      .subscribe({
        next: (d) => {
          this.funciones = d;
          this.pag.ajustar(this.funcionesFiltradas.length);
          refrescarVista(this.cdr);
        }
      });
  }

  private abrirFormularioYScroll(): void {
    refrescarVista(this.cdr);
    queueMicrotask(() => {
      const panel = document.getElementById('funcion-form-panel');
      if (panel) scrollA(panel, { offset: 16 });
    });
  }

  private aIsoDateTime(local: string): string {
    return local.length === 16 ? `${local}:00` : local;
  }

  private aDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso.slice(0, 16);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}