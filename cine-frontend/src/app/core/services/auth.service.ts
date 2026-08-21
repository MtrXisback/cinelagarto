import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { returnUrlPermitida } from '../utils/auth-redirect.util';
import { LoginRequest, LoginResponse, RegistroRequest, UsuarioSesion } from '../../models';

const STORAGE_KEY = 'cine_sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiUrl}/cine/usuarios`;
  private readonly sesionSignal = signal<UsuarioSesion | null>(this.cargarSesion());

  readonly sesion = this.sesionSignal.asReadonly();
  readonly estaLogueado = computed(() => this.sesionSignal() !== null);
  readonly esAdmin = computed(() => this.sesionSignal()?.rol === 'ADMIN');
  readonly nombreUsuario = computed(() => this.sesionSignal()?.nombre ?? '');

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router
  ) {}

  login(credenciales: LoginRequest) {
    return this.http.post<LoginResponse>(`${this.api}/login`, credenciales).pipe(
      tap((response) => this.guardarSesion(response))
    );
  }

  registro(datos: RegistroRequest) {
    return this.http.post(`${this.api}/registro`, datos);
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sesionSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.sesionSignal()?.token ?? null;
  }

  rutaTrasLogin(returnUrl?: string | null): string {
    const rol = this.sesionSignal()?.rol ?? 'CLIENTE';
    const destino = returnUrlPermitida(returnUrl, rol);
    if (destino) return destino;
    return rol === 'ADMIN' ? '/admin' : '/cartelera';
  }

  private guardarSesion(response: LoginResponse): void {
    const sesion: UsuarioSesion = {
      token: response.token,
      idUsuario: response.idUsuario,
      nombre: response.nombre,
      email: response.email,
      rol: response.rol
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
    this.sesionSignal.set(sesion);
  }

  private cargarSesion(): UsuarioSesion | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UsuarioSesion;
    } catch {
      return null;
    }
  }
}