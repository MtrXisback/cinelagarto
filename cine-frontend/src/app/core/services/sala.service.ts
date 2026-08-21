import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Sala } from '../../models';
import { normalizarSala } from '../utils/sala.util';

@Injectable({ providedIn: 'root' })
export class SalaService {
  private readonly api = `${environment.apiUrl}/cine/salas`;

  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Sala[]>(this.api).pipe(
      map((salas) => salas.map((sala) => normalizarSala(sala)))
    );
  }

  crear(sala: Sala) {
    return this.http.post<Sala>(this.api, sala);
  }

  actualizar(sala: Sala) {
    return this.http.put<Sala>(this.api, sala);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}