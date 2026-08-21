import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Funcion } from '../../models';

@Injectable({ providedIn: 'root' })
export class FuncionService {
  private readonly api = `${environment.apiUrl}/cine/funciones`;

  constructor(private readonly http: HttpClient) {}

  buscarPorPelicula(idPeli: number) {
    return this.http.get<Funcion[]>(`${this.api}/buscar-pelicula`, {
      params: { idPeli: idPeli.toString() }
    });
  }

  buscarPorId(id: number) {
    return this.http.get<Funcion>(`${this.api}/${id}`);
  }

  listar() {
    return this.http.get<Funcion[]>(this.api);
  }

  crear(funcion: Funcion) {
    return this.http.post<Funcion>(this.api, funcion);
  }

  actualizar(funcion: Funcion) {
    return this.http.put<Funcion>(this.api, funcion);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}