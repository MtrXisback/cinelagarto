import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PeliculaService } from '../../core/services/pelicula.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { scrollA } from '../../core/utils/scroll.util';
import { Pelicula } from '../../models';
import { PeliculaPosterComponent } from '../../shared/pelicula-poster/pelicula-poster.component';
import { PaginacionAdmin } from './admin-pagination.util';
import { AdminTablePaginationComponent } from './admin-table-pagination.component';

@Component({
  selector: 'app-admin-peliculas',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, PeliculaPosterComponent, AdminTablePaginationComponent],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Catálogo</span>
        <h1>Películas</h1>
        <p>Administra el catálogo de películas en cartelera.</p>
      </div>

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="admin-toolbar">
        <span class="badge">{{ peliculasFiltradas.length }} de {{ peliculas.length }} registradas</span>
        <button type="button" class="btn-admin-primary" (click)="nueva()">+ Nueva película</button>
      </div>

      <div class="admin-filters">
        <div class="admin-filters__group admin-filters__group--wide">
          <label for="filtro-peli-texto">Buscar</label>
          <input id="filtro-peli-texto" type="search" [(ngModel)]="filtroTexto" (ngModelChange)="aplicarFiltros()" placeholder="Título, categoría o año..." />
        </div>
        <div class="admin-filters__group">
          <label for="filtro-peli-anio">Año</label>
          <select id="filtro-peli-anio" [(ngModel)]="filtroAnio" (ngModelChange)="aplicarFiltros()">
            <option value="">Todos</option>
            @for (anio of aniosDisponibles; track anio) {
              <option [value]="anio">{{ anio }}</option>
            }
          </select>
        </div>
        <div class="admin-filters__group">
          <label for="filtro-peli-cat">Categoría</label>
          <select id="filtro-peli-cat" [(ngModel)]="filtroCategoria" (ngModelChange)="aplicarFiltros()">
            <option value="">Todas</option>
            @for (cat of categoriasDisponibles; track cat) {
              <option [value]="cat">{{ cat }}</option>
            }
          </select>
        </div>
      </div>

      @if (mostrarForm) {
        <div id="pelicula-form-panel" class="form-panel" [class.form-panel--editing]="editando">
          <div class="form-panel__head">
            <h3>{{ editando ? 'Editar película' : 'Nueva película' }}</h3>
            <button type="button" class="btn-admin-ghost btn-admin-ghost--sm" (click)="cancelarForm()">Cerrar</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="guardar()" class="form-editor">
            <div class="form-editor__fields">
              <div class="form-grid">
                <div class="form-group">
                  <label>Nombre</label>
                  <input formControlName="nombrePeli" placeholder="Ej: Avatar 3" />
                </div>
                <div class="form-group">
                  <label>Categoría</label>
                  <input formControlName="categoria" placeholder="Ej: Ciencia ficción" />
                </div>
                <div class="form-group">
                  <label>Clasificación</label>
                  <input formControlName="clasificacion" placeholder="Ej: +14" />
                </div>
                <div class="form-group">
                  <label>Calificación</label>
                  <input formControlName="calificacion" placeholder="Ej: 8.5" />
                </div>
                <div class="form-group">
                  <label>Año</label>
                  <input formControlName="anio" placeholder="Ej: 2026" />
                </div>
                <div class="form-group form-group-wide">
                  <label>URL del póster</label>
                  <input formControlName="urlImagen" placeholder="https://... o assets/posters/mi-pelicula.jpg" />
                  <small class="field-hint">Opcional. Si lo dejas vacío se usa un póster decorativo automático.</small>
                </div>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn-admin-primary" [disabled]="form.invalid || guardando">
                  {{ guardando ? 'Guardando...' : (editando ? 'Actualizar' : 'Crear') }}
                </button>
                <button type="button" class="btn-admin-ghost" (click)="cancelarForm()">Cancelar</button>
              </div>
            </div>
            <aside class="form-editor__preview">
              <span class="preview-label">Vista previa</span>
              @if (vistaPrevia) {
                <app-pelicula-poster [pelicula]="vistaPrevia" variante="preview" />
                <p class="preview-name">{{ vistaPrevia.nombrePeli }}</p>
              } @else {
                <div class="preview-placeholder">
                  <span>Escribe un nombre para ver el póster</span>
                </div>
              }
            </aside>
          </form>
        </div>
      }

      @if (cargando) {
        <div class="loading-state"><div class="spinner"></div></div>
      } @else if (peliculas.length === 0) {
        <div class="empty-state">
          <h3>Sin películas</h3>
          <p>Agrega la primera película al catálogo.</p>
        </div>
      } @else if (peliculasFiltradas.length === 0) {
        <div class="empty-state">
          <h3>Sin coincidencias</h3>
          <p>No hay películas con los filtros seleccionados.</p>
        </div>
      } @else {
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(peliculasFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(peliculasFiltradas.length)"
            [rangoFin]="pag.rangoFin(peliculasFiltradas.length)"
            [total]="peliculasFiltradas.length"
            etiqueta="películas"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
          <table class="admin-table">
            <thead>
              <tr>
                <th class="col-id">ID</th>
                <th class="col-poster">Póster</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Clasificación</th>
                <th>Calificación</th>
                <th>Año</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (p of peliculasPagina; track p.idPeli) {
                <tr [class.fila-activa]="editando && editId === p.idPeli">
                  <td class="col-id">{{ p.idPeli }}</td>
                  <td class="col-poster">
                    <div class="admin-poster-cell">
                      <app-pelicula-poster [pelicula]="p" variante="thumb" />
                    </div>
                  </td>
                  <td><strong>{{ p.nombrePeli }}</strong></td>
                  <td>{{ p.categoria }}</td>
                  <td>{{ p.clasificacion }}</td>
                  <td>{{ p.calificacion }}</td>
                  <td>{{ p.anio }}</td>
                  <td>
                    <button type="button" class="btn-icon edit" (click)="editar(p)">Editar</button>
                    <button type="button" class="btn-icon delete" (click)="eliminar(p)">Eliminar</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <app-admin-table-pagination
            posicion="bottom"
            [paginaActual]="pag.paginaActual"
            [totalPaginas]="pag.totalPaginas(peliculasFiltradas.length)"
            [rangoInicio]="pag.rangoInicio(peliculasFiltradas.length)"
            [rangoFin]="pag.rangoFin(peliculasFiltradas.length)"
            [total]="peliculasFiltradas.length"
            etiqueta="películas"
            (anterior)="pagAnterior()"
            (siguiente)="pagSiguiente()" />
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminPeliculasComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly peliculaService = inject(PeliculaService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pag = new PaginacionAdmin();

  peliculas: Pelicula[] = [];
  filtroTexto = '';
  filtroAnio = '';
  filtroCategoria = '';
  cargando = true;
  guardando = false;
  mostrarForm = false;
  editando = false;
  editId: number | null = null;
  mensaje = '';
  error = '';

  get peliculasFiltradas(): Pelicula[] {
    const q = this.filtroTexto.trim().toLowerCase();
    return this.peliculas
      .filter((p) => {
        if (q) {
          const coincide =
            p.nombrePeli.toLowerCase().includes(q) ||
            p.categoria.toLowerCase().includes(q) ||
            (p.anio ?? '').includes(q);
          if (!coincide) return false;
        }
        if (this.filtroAnio && p.anio !== this.filtroAnio) return false;
        if (this.filtroCategoria && p.categoria !== this.filtroCategoria) return false;
        return true;
      })
      .sort((a, b) => a.nombrePeli.localeCompare(b.nombrePeli, 'es'));
  }

  get peliculasPagina(): Pelicula[] {
    return this.pag.paginar(this.peliculasFiltradas);
  }

  get aniosDisponibles(): string[] {
    return [...new Set(this.peliculas.map((p) => p.anio).filter(Boolean))].sort().reverse();
  }

  get categoriasDisponibles(): string[] {
    return [...new Set(this.peliculas.map((p) => p.categoria).filter(Boolean))].sort();
  }

  form = this.fb.group({
    nombrePeli: ['', Validators.required],
    categoria: ['', Validators.required],
    clasificacion: ['', Validators.required],
    calificacion: [''],
    anio: ['', Validators.required],
    urlImagen: ['']
  });

  get vistaPrevia(): Pelicula | null {
    const nombre = this.form.get('nombrePeli')?.value?.trim();
    if (!nombre) {
      return null;
    }
    return {
      idPeli: this.editId ?? 1,
      nombrePeli: nombre,
      categoria: this.form.get('categoria')?.value ?? '',
      clasificacion: this.form.get('clasificacion')?.value ?? '',
      calificacion: this.form.get('calificacion')?.value ?? '',
      anio: this.form.get('anio')?.value ?? '',
      urlImagen: this.form.get('urlImagen')?.value ?? ''
    };
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    refrescarVista(this.cdr);
    this.peliculaService.listar().subscribe({
      next: (data) => {
        this.peliculas = data;
        this.pag.ajustar(this.peliculasFiltradas.length);
        this.cargando = false;
        refrescarVista(this.cdr);
      },
      error: () => {
        this.error = 'No se pudieron cargar las películas';
        this.cargando = false;
        refrescarVista(this.cdr);
      }
    });
  }

  nueva(): void {
    this.editando = false;
    this.editId = null;
    this.form.reset();
    this.mostrarForm = true;
    this.mensaje = '';
    this.error = '';
    this.abrirFormularioYScroll();
  }

  aplicarFiltros(): void {
    this.pag.reiniciar();
    refrescarVista(this.cdr);
  }

  pagAnterior(): void {
    this.pag.anterior();
    refrescarVista(this.cdr);
  }

  pagSiguiente(): void {
    this.pag.siguiente(this.peliculasFiltradas.length);
    refrescarVista(this.cdr);
  }

  editar(p: Pelicula): void {
    const indice = this.peliculasFiltradas.findIndex((item) => item.idPeli === p.idPeli);
    this.pag.irAPaginaDeIndice(indice);
    this.editando = true;
    this.editId = p.idPeli ?? null;
    this.form.patchValue({
      nombrePeli: p.nombrePeli,
      categoria: p.categoria,
      clasificacion: p.clasificacion,
      calificacion: p.calificacion,
      anio: p.anio,
      urlImagen: p.urlImagen ?? ''
    });
    this.mostrarForm = true;
    this.mensaje = '';
    this.error = '';
    this.abrirFormularioYScroll();
  }

  private abrirFormularioYScroll(): void {
    refrescarVista(this.cdr);
    queueMicrotask(() => {
      const panel = document.getElementById('pelicula-form-panel');
      if (panel) {
        scrollA(panel, { offset: 16 });
      }
    });
  }

  cancelarForm(): void {
    this.mostrarForm = false;
    this.form.reset();
    refrescarVista(this.cdr);
  }

  guardar(): void {
    if (this.form.invalid) return;
    this.guardando = true;
    this.mensaje = '';
    this.error = '';
    refrescarVista(this.cdr);

    const datos = this.form.getRawValue() as Omit<Pelicula, 'idPeli'>;
    const payload: Pelicula = this.editando && this.editId
      ? { ...datos, idPeli: this.editId }
      : datos;

    const op = this.editando
      ? this.peliculaService.actualizar(payload)
      : this.peliculaService.crear(payload);

    op.subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarForm = false;
        this.mensaje = this.editando ? 'Película actualizada' : 'Película creada';
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'No se pudo guardar la película';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminar(p: Pelicula): void {
    if (!p.idPeli || !confirm(`¿Eliminar "${p.nombrePeli}"?`)) return;
    this.peliculaService.eliminar(p.idPeli).subscribe({
      next: () => {
        this.mensaje = 'Película eliminada';
        this.cargar();
      },
      error: (err) => {
        this.error = err.error?.mensaje ?? 'No se pudo eliminar la película';
        refrescarVista(this.cdr);
      }
    });
  }
}