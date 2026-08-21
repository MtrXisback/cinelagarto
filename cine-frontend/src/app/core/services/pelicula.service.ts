import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Pelicula } from '../../models';

@Injectable({ providedIn: 'root' })
export class PeliculaService {
  private readonly api = `${environment.apiUrl}/cine/peliculas`;

  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Pelicula[]>(this.api);
  }

  listarDestacadas() {
    return this.http.get<Pelicula[]>(`${this.api}/destacadas`);
  }

  guardarDestacadas(ids: number[]) {
    return this.http.put<Pelicula[]>(`${this.api}/destacadas`, { ids });
  }

  buscarPorId(id: number) {
    return this.http.get<Pelicula>(`${this.api}/${id}`);
  }

  crear(pelicula: Pelicula) {
    return this.http.post<Pelicula>(this.api, pelicula);
  }

  actualizar(pelicula: Pelicula) {
    return this.http.put<Pelicula>(this.api, pelicula);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}