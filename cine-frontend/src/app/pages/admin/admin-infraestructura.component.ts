import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CineService } from '../../core/services/cine.service';
import { SalaService } from '../../core/services/sala.service';
import { AsientoService } from '../../core/services/asiento.service';
import { refrescarVista } from '../../core/utils/cdr.util';
import { scrollA } from '../../core/utils/scroll.util';
import { Asiento, Cine, Sala } from '../../models';
import { PaginacionAdmin, TAMANO_PAGINA_ASIENTOS } from './admin-pagination.util';
import { AdminTablePaginationComponent } from './admin-table-pagination.component';

type Tab = 'cines' | 'salas' | 'asientos';

@Component({
  selector: 'app-admin-infraestructura',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, AdminTablePaginationComponent],
  template: `
    <div class="admin-page">
      <div class="admin-header">
        <span class="section-label">Infraestructura</span>
        <h1>Cines, salas y asientos</h1>
        <p>Gestiona sedes, salas y butacas con filtros por local.</p>
      </div>

      @if (mensaje) { <div class="alert success">{{ mensaje }}</div> }
      @if (error) { <div class="alert error">{{ error }}</div> }

      <div class="tab-bar">
        <button type="button" class="tab-btn" [class.active]="tab === 'cines'" (click)="cambiarTab('cines')">Cines</button>
        <button type="button" class="tab-btn" [class.active]="tab === 'salas'" (click)="cambiarTab('salas')">Salas</button>
        <button type="button" class="tab-btn" [class.active]="tab === 'asientos'" (click)="cambiarTab('asientos')">Asientos</button>
      </div>

      @if (tab === 'cines') {
        <div class="admin-toolbar">
          <span class="badge">{{ cinesFiltrados.length }} de {{ cines.length }} cines</span>
          <button type="button" class="btn-admin-primary" (click)="nuevoCine()">+ Nuevo cine</button>
        </div>
        <div class="admin-filters">
          <div class="admin-filters__group admin-filters__group--wide">
            <label for="filtro-cines">Buscar sede</label>
            <input id="filtro-cines" type="search" [(ngModel)]="filtroTextoCines" (ngModelChange)="aplicarFiltrosCines()" placeholder="Nombre, dirección o ciudad..." />
          </div>
        </div>
        @if (formCineVisible) {
          <div id="infra-form-panel" class="form-panel">
            <h3>{{ editCineId ? 'Editar cine' : 'Nuevo cine' }}</h3>
            <form [formGroup]="cineForm" (ngSubmit)="guardarCine()">
              <div class="form-grid">
                <div class="form-group"><label>Nombre</label><input formControlName="nombreCine" /></div>
                <div class="form-group"><label>Dirección</label><input formControlName="direccion" /></div>
                <div class="form-group"><label>Ciudad</label><input formControlName="ciudad" /></div>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn-admin-primary" [disabled]="cineForm.invalid || guardando">Guardar</button>
                <button type="button" class="btn-admin-ghost" (click)="formCineVisible = false">Cancelar</button>
              </div>
            </form>
          </div>
        }
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pagCines.paginaActual"
            [totalPaginas]="pagCines.totalPaginas(cinesFiltrados.length)"
            [rangoInicio]="pagCines.rangoInicio(cinesFiltrados.length)"
            [rangoFin]="pagCines.rangoFin(cinesFiltrados.length)"
            [total]="cinesFiltrados.length"
            etiqueta="cines"
            (anterior)="pagCinesAnterior()"
            (siguiente)="pagCinesSiguiente()" />
          <table class="admin-table">
            <thead><tr><th>ID</th><th>Nombre</th><th>Dirección</th><th>Ciudad</th><th>Acciones</th></tr></thead>
            <tbody>
              @for (c of cinesPagina; track c.idCine) {
                <tr>
                  <td>{{ c.idCine }}</td>
                  <td><strong>{{ c.nombreCine }}</strong></td>
                  <td>{{ c.direccion }}</td>
                  <td>{{ c.ciudad }}</td>
                  <td>
                    <button type="button" class="btn-icon edit" (click)="editarCine(c)">Editar</button>
                    <button type="button" class="btn-icon delete" (click)="eliminarCine(c)">Eliminar</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab === 'salas') {
        <div class="admin-toolbar">
          <span class="badge">{{ salasFiltradas.length }} de {{ salas.length }} salas</span>
          <button type="button" class="btn-admin-primary" (click)="nuevaSala()">+ Nueva sala</button>
        </div>
        <div class="admin-filters">
          <div class="admin-filters__group admin-filters__group--wide">
            <label for="filtro-cine-salas">Sede</label>
            <select id="filtro-cine-salas" [(ngModel)]="filtroCineSalas" (ngModelChange)="aplicarFiltrosSalas()">
              <option [ngValue]="null">Todas las sedes</option>
              @for (c of cines; track c.idCine) {
                <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
              }
            </select>
          </div>
          <div class="admin-filters__group">
            <label for="filtro-pantalla">Pantalla</label>
            <select id="filtro-pantalla" [(ngModel)]="filtroPantalla" (ngModelChange)="aplicarFiltrosSalas()">
              <option value="">Todas</option>
              @for (tipo of tiposPantalla; track tipo) {
                <option [value]="tipo">{{ tipo }}</option>
              }
            </select>
          </div>
        </div>
        @if (formSalaVisible) {
          <div id="infra-form-panel" class="form-panel">
            <h3>{{ editSalaId ? 'Editar sala' : 'Nueva sala' }}</h3>
            <form [formGroup]="salaForm" (ngSubmit)="guardarSala()">
              <div class="form-grid">
                <div class="form-group"><label>Número de sala</label><input formControlName="numSala" /></div>
                <div class="form-group"><label>Capacidad</label><input type="number" formControlName="capacidad" /></div>
                <div class="form-group"><label>Tipo pantalla</label><input formControlName="tipoPantalla" placeholder="Ej: IMAX, 2D" /></div>
                <div class="form-group">
                  <label>Cine</label>
                  <select formControlName="idCine">
                    <option [ngValue]="null" disabled>Seleccionar cine</option>
                    @for (c of cines; track c.idCine) {
                      <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
                    }
                  </select>
                </div>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn-admin-primary" [disabled]="salaForm.invalid || guardando">Guardar</button>
                <button type="button" class="btn-admin-ghost" (click)="formSalaVisible = false">Cancelar</button>
              </div>
            </form>
          </div>
        }
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pagSalas.paginaActual"
            [totalPaginas]="pagSalas.totalPaginas(salasFiltradas.length)"
            [rangoInicio]="pagSalas.rangoInicio(salasFiltradas.length)"
            [rangoFin]="pagSalas.rangoFin(salasFiltradas.length)"
            [total]="salasFiltradas.length"
            etiqueta="salas"
            (anterior)="pagSalasAnterior()"
            (siguiente)="pagSalasSiguiente()" />
          <table class="admin-table">
            <thead><tr><th>ID</th><th>Sala</th><th>Capacidad</th><th>Pantalla</th><th>Sede</th><th>Acciones</th></tr></thead>
            <tbody>
              @for (s of salasPagina; track s.idSala) {
                <tr>
                  <td>{{ s.idSala }}</td>
                  <td><strong>{{ s.numSala }}</strong></td>
                  <td>{{ s.capacidad }}</td>
                  <td>{{ s.tipoPantalla }}</td>
                  <td>{{ nombreCine(s.idCine) }}</td>
                  <td>
                    <button type="button" class="btn-icon edit" (click)="editarSala(s)">Editar</button>
                    <button type="button" class="btn-icon delete" (click)="eliminarSala(s)">Eliminar</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (tab === 'asientos') {
        <div class="admin-toolbar">
          <span class="badge">{{ asientosFiltrados.length }} de {{ asientos.length }} asientos</span>
          <button type="button" class="btn-admin-primary" (click)="nuevoAsiento()">+ Nuevo asiento</button>
        </div>
        <div class="admin-filters">
          <div class="admin-filters__group admin-filters__group--wide">
            <label for="filtro-cine-asientos">Sede</label>
            <select id="filtro-cine-asientos" [(ngModel)]="filtroCineAsientos" (ngModelChange)="cambiarFiltroCineAsientos()">
              <option [ngValue]="null">Todas las sedes</option>
              @for (c of cines; track c.idCine) {
                <option [ngValue]="c.idCine">{{ c.nombreCine }}</option>
              }
            </select>
          </div>
          <div class="admin-filters__group admin-filters__group--wide">
            <label for="filtro-sala-asientos">Sala</label>
            <select id="filtro-sala-asientos" [(ngModel)]="filtroSalaAsientos" (ngModelChange)="aplicarFiltrosAsientos()">
              <option [ngValue]="null">Todas las salas</option>
              @for (s of salasParaFiltroAsientos; track s.idSala) {
                <option [ngValue]="s.idSala">{{ s.numSala }} · {{ nombreCine(s.idCine) }}</option>
              }
            </select>
          </div>
          <div class="admin-filters__group">
            <label for="filtro-tipo-asiento">Tipo</label>
            <select id="filtro-tipo-asiento" [(ngModel)]="filtroTipoAsiento" (ngModelChange)="aplicarFiltrosAsientos()">
              <option value="">Todos</option>
              <option value="Normal">Normal</option>
              <option value="VIP">VIP</option>
            </select>
          </div>
        </div>
        @if (formAsientoVisible) {
          <div id="infra-form-panel" class="form-panel">
            <h3>{{ editAsientoId ? 'Editar asiento' : 'Nuevo asiento' }}</h3>
            <form [formGroup]="asientoForm" (ngSubmit)="guardarAsiento()">
              <div class="form-grid">
                <div class="form-group"><label>Fila</label><input formControlName="fila" placeholder="Ej: A" /></div>
                <div class="form-group"><label>Número</label><input type="number" formControlName="numero" /></div>
                <div class="form-group"><label>Tipo</label><input formControlName="tipoAsiento" placeholder="Ej: VIP, Normal" /></div>
                <div class="form-group">
                  <label>Sala</label>
                  <select formControlName="idSala">
                    <option [ngValue]="null" disabled>Seleccionar sala</option>
                    @for (s of salas; track s.idSala) {
                      <option [ngValue]="s.idSala">{{ s.numSala }} ({{ nombreCine(s.idCine) }})</option>
                    }
                  </select>
                </div>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn-admin-primary" [disabled]="asientoForm.invalid || guardando">Guardar</button>
                <button type="button" class="btn-admin-ghost" (click)="formAsientoVisible = false">Cancelar</button>
              </div>
            </form>
          </div>
        }
        <div class="admin-card admin-table-wrap">
          <app-admin-table-pagination
            posicion="top"
            [paginaActual]="pagAsientos.paginaActual"
            [totalPaginas]="pagAsientos.totalPaginas(asientosFiltrados.length)"
            [rangoInicio]="pagAsientos.rangoInicio(asientosFiltrados.length)"
            [rangoFin]="pagAsientos.rangoFin(asientosFiltrados.length)"
            [total]="asientosFiltrados.length"
            etiqueta="asientos"
            (anterior)="pagAsientosAnterior()"
            (siguiente)="pagAsientosSiguiente()" />
          <table class="admin-table">
            <thead><tr><th>ID</th><th>Fila</th><th>Número</th><th>Tipo</th><th>Sala</th><th>Sede</th><th>Acciones</th></tr></thead>
            <tbody>
              @for (a of asientosPagina; track a.idAsiento) {
                <tr>
                  <td>{{ a.idAsiento }}</td>
                  <td>{{ a.fila }}</td>
                  <td>{{ a.numero }}</td>
                  <td>{{ a.tipoAsiento }}</td>
                  <td>{{ nombreSala(a.idSala) }}</td>
                  <td>{{ sedeDeSala(a.idSala) }}</td>
                  <td>
                    <button type="button" class="btn-icon edit" (click)="editarAsiento(a)">Editar</button>
                    <button type="button" class="btn-icon delete" (click)="eliminarAsiento(a)">Eliminar</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styleUrls: ['./admin-shared.scss']
})
export class AdminInfraestructuraComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cineService = inject(CineService);
  private readonly salaService = inject(SalaService);
  private readonly asientoService = inject(AsientoService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pagCines = new PaginacionAdmin();
  readonly pagSalas = new PaginacionAdmin();
  readonly pagAsientos = new PaginacionAdmin(TAMANO_PAGINA_ASIENTOS);

  tab: Tab = 'cines';
  cines: Cine[] = [];
  salas: Sala[] = [];
  asientos: Asiento[] = [];
  guardando = false;
  mensaje = '';
  error = '';

  filtroTextoCines = '';
  filtroCineSalas: number | null = null;
  filtroPantalla = '';
  filtroCineAsientos: number | null = null;
  filtroSalaAsientos: number | null = null;
  filtroTipoAsiento = '';

  formCineVisible = false;
  editCineId: number | null = null;
  formSalaVisible = false;
  editSalaId: number | null = null;
  formAsientoVisible = false;
  editAsientoId: number | null = null;

  cineForm = this.fb.group({
    nombreCine: ['', Validators.required],
    direccion: ['', Validators.required],
    ciudad: ['', Validators.required]
  });

  salaForm = this.fb.group({
    numSala: ['', Validators.required],
    capacidad: [0, [Validators.required, Validators.min(1)]],
    tipoPantalla: ['', Validators.required],
    idCine: [null as number | null, Validators.required]
  });

  asientoForm = this.fb.group({
    fila: ['', Validators.required],
    numero: [0, [Validators.required, Validators.min(1)]],
    tipoAsiento: ['', Validators.required],
    idSala: [null as number | null, Validators.required]
  });

  get tiposPantalla(): string[] {
    return [...new Set(this.salas.map((s) => s.tipoPantalla).filter(Boolean))].sort();
  }

  get cinesFiltrados(): Cine[] {
    const q = this.filtroTextoCines.trim().toLowerCase();
    if (!q) return this.cines;
    return this.cines.filter(
      (c) =>
        c.nombreCine.toLowerCase().includes(q) ||
        c.direccion.toLowerCase().includes(q) ||
        c.ciudad.toLowerCase().includes(q)
    );
  }

  get cinesPagina(): Cine[] {
    return this.pagCines.paginar(this.cinesFiltrados);
  }

  get salasFiltradas(): Sala[] {
    return this.salas
      .filter((s) => this.filtroCineSalas == null || s.idCine === this.filtroCineSalas)
      .filter((s) => !this.filtroPantalla || s.tipoPantalla === this.filtroPantalla)
      .sort((a, b) => a.numSala.localeCompare(b.numSala, 'es'));
  }

  get salasPagina(): Sala[] {
    return this.pagSalas.paginar(this.salasFiltradas);
  }

  get salasParaFiltroAsientos(): Sala[] {
    if (this.filtroCineAsientos == null) return this.salas;
    return this.salas.filter((s) => s.idCine === this.filtroCineAsientos);
  }

  get asientosFiltrados(): Asiento[] {
    return this.asientos
      .filter((a) => {
        const sala = this.salas.find((s) => s.idSala === a.idSala);
        if (!sala) return this.filtroCineAsientos == null && this.filtroSalaAsientos == null;
        if (this.filtroSalaAsientos != null && a.idSala !== this.filtroSalaAsientos) return false;
        if (this.filtroCineAsientos != null && sala.idCine !== this.filtroCineAsientos) return false;
        if (this.filtroTipoAsiento && a.tipoAsiento !== this.filtroTipoAsiento) return false;
        return true;
      })
      .sort((a, b) => a.fila.localeCompare(b.fila) || a.numero - b.numero);
  }

  get asientosPagina(): Asiento[] {
    return this.pagAsientos.paginar(this.asientosFiltrados);
  }

  ngOnInit(): void {
    refrescarVista(this.cdr);
    this.cargarTodo();
  }

  cambiarTab(t: Tab): void {
    this.tab = t;
    this.mensaje = '';
    this.error = '';
    refrescarVista(this.cdr);
  }

  cargarTodo(): void {
    this.cineService.listar().subscribe({
      next: (d) => {
        this.cines = d;
        this.pagCines.ajustar(this.cinesFiltrados.length);
        refrescarVista(this.cdr);
      }
    });
    this.salaService.listar().subscribe({
      next: (d) => {
        this.salas = d;
        this.pagSalas.ajustar(this.salasFiltradas.length);
        refrescarVista(this.cdr);
      }
    });
    this.asientoService.listar().subscribe({
      next: (d) => {
        this.asientos = d;
        this.pagAsientos.ajustar(this.asientosFiltrados.length);
        refrescarVista(this.cdr);
      }
    });
  }

  aplicarFiltrosCines(): void {
    this.pagCines.reiniciar();
    refrescarVista(this.cdr);
  }

  aplicarFiltrosSalas(): void {
    this.pagSalas.reiniciar();
    refrescarVista(this.cdr);
  }

  aplicarFiltrosAsientos(): void {
    this.pagAsientos.reiniciar();
    refrescarVista(this.cdr);
  }

  cambiarFiltroCineAsientos(): void {
    if (this.filtroSalaAsientos != null) {
      const sala = this.salas.find((s) => s.idSala === this.filtroSalaAsientos);
      if (sala && this.filtroCineAsientos != null && sala.idCine !== this.filtroCineAsientos) {
        this.filtroSalaAsientos = null;
      }
    }
    this.aplicarFiltrosAsientos();
  }

  pagCinesAnterior(): void { this.pagCines.anterior(); refrescarVista(this.cdr); }
  pagCinesSiguiente(): void { this.pagCines.siguiente(this.cinesFiltrados.length); refrescarVista(this.cdr); }
  pagSalasAnterior(): void { this.pagSalas.anterior(); refrescarVista(this.cdr); }
  pagSalasSiguiente(): void { this.pagSalas.siguiente(this.salasFiltradas.length); refrescarVista(this.cdr); }
  pagAsientosAnterior(): void { this.pagAsientos.anterior(); refrescarVista(this.cdr); }
  pagAsientosSiguiente(): void { this.pagAsientos.siguiente(this.asientosFiltrados.length); refrescarVista(this.cdr); }

  nombreCine(id: number): string {
    return this.cines.find((c) => c.idCine === id)?.nombreCine ?? `#${id}`;
  }

  nombreSala(id: number): string {
    const sala = this.salas.find((s) => s.idSala === id);
    return sala ? sala.numSala : `#${id}`;
  }

  sedeDeSala(idSala: number): string {
    const sala = this.salas.find((s) => s.idSala === idSala);
    if (!sala) return '—';
    return this.cines.find((c) => c.idCine === sala.idCine)?.nombreCine?.replace('Cine Lagarto ', '') ?? '—';
  }

  nuevoCine(): void {
    this.editCineId = null;
    this.cineForm.reset();
    this.formCineVisible = true;
    this.scrollForm();
  }

  editarCine(c: Cine): void {
    this.editCineId = c.idCine ?? null;
    this.cineForm.patchValue(c);
    this.formCineVisible = true;
    this.scrollForm();
  }

  guardarCine(): void {
    if (this.cineForm.invalid) return;
    this.guardando = true;
    refrescarVista(this.cdr);
    const datos = this.cineForm.getRawValue() as Cine;
    const payload: Cine = this.editCineId ? { ...datos, idCine: this.editCineId } : datos;
    const op = this.editCineId ? this.cineService.actualizar(payload) : this.cineService.crear(payload);
    op.subscribe({
      next: () => {
        this.guardando = false;
        this.formCineVisible = false;
        this.mensaje = 'Cine guardado';
        this.cargarTodo();
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'Error al guardar cine';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminarCine(c: Cine): void {
    if (!c.idCine || !confirm(`¿Eliminar "${c.nombreCine}"?`)) return;
    this.cineService.eliminar(c.idCine).subscribe({
      next: () => { this.mensaje = 'Cine eliminado'; this.cargarTodo(); },
      error: (err) => {
        this.error = err.error?.mensaje ?? 'No se pudo eliminar';
        refrescarVista(this.cdr);
      }
    });
  }

  nuevaSala(): void {
    this.editSalaId = null;
    this.salaForm.reset({ capacidad: 50, idCine: this.filtroCineSalas });
    this.formSalaVisible = true;
    this.scrollForm();
  }

  editarSala(s: Sala): void {
    const indice = this.salasFiltradas.findIndex((item) => item.idSala === s.idSala);
    this.pagSalas.irAPaginaDeIndice(indice);
    this.editSalaId = s.idSala ?? null;
    this.salaForm.patchValue(s);
    this.formSalaVisible = true;
    this.scrollForm();
  }

  guardarSala(): void {
    if (this.salaForm.invalid) return;
    this.guardando = true;
    refrescarVista(this.cdr);
    const datos = this.salaForm.getRawValue() as Sala;
    const payload: Sala = this.editSalaId ? { ...datos, idSala: this.editSalaId } : datos;
    const op = this.editSalaId ? this.salaService.actualizar(payload) : this.salaService.crear(payload);
    op.subscribe({
      next: () => {
        this.guardando = false;
        this.formSalaVisible = false;
        this.mensaje = 'Sala guardada';
        this.cargarTodo();
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'Error al guardar sala';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminarSala(s: Sala): void {
    if (!s.idSala || !confirm(`¿Eliminar sala ${s.numSala}?`)) return;
    this.salaService.eliminar(s.idSala).subscribe({
      next: () => { this.mensaje = 'Sala eliminada'; this.cargarTodo(); },
      error: (err) => {
        this.error = err.error?.mensaje ?? 'No se pudo eliminar';
        refrescarVista(this.cdr);
      }
    });
  }

  nuevoAsiento(): void {
    this.editAsientoId = null;
    this.asientoForm.reset({ numero: 1, idSala: this.filtroSalaAsientos });
    this.formAsientoVisible = true;
    this.scrollForm();
  }

  editarAsiento(a: Asiento): void {
    const indice = this.asientosFiltrados.findIndex((item) => item.idAsiento === a.idAsiento);
    this.pagAsientos.irAPaginaDeIndice(indice);
    this.editAsientoId = a.idAsiento ?? null;
    this.asientoForm.patchValue(a);
    this.formAsientoVisible = true;
    this.scrollForm();
  }

  guardarAsiento(): void {
    if (this.asientoForm.invalid) return;
    this.guardando = true;
    refrescarVista(this.cdr);
    const datos = this.asientoForm.getRawValue() as Asiento;
    const payload: Asiento = this.editAsientoId ? { ...datos, idAsiento: this.editAsientoId } : datos;
    const op = this.editAsientoId ? this.asientoService.actualizar(payload) : this.asientoService.crear(payload);
    op.subscribe({
      next: () => {
        this.guardando = false;
        this.formAsientoVisible = false;
        this.mensaje = 'Asiento guardado';
        this.cargarTodo();
      },
      error: (err) => {
        this.guardando = false;
        this.error = err.error?.mensaje ?? 'Error al guardar asiento';
        refrescarVista(this.cdr);
      }
    });
  }

  eliminarAsiento(a: Asiento): void {
    if (!a.idAsiento || !confirm(`¿Eliminar asiento ${a.fila}${a.numero}?`)) return;
    this.asientoService.eliminar(a.idAsiento).subscribe({
      next: () => { this.mensaje = 'Asiento eliminado'; this.cargarTodo(); },
      error: (err) => {
        this.error = err.error?.mensaje ?? 'No se pudo eliminar';
        refrescarVista(this.cdr);
      }
    });
  }

  private scrollForm(): void {
    refrescarVista(this.cdr);
    queueMicrotask(() => {
      const panel = document.getElementById('infra-form-panel');
      if (panel) scrollA(panel, { offset: 16 });
    });
  }
}