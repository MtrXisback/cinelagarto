import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Cine } from '../../models';

@Injectable({ providedIn: 'root' })
export class CineService {
  private readonly api = `${environment.apiUrl}/cine/cines`;

  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Cine[]>(this.api);
  }

  crear(cine: Cine) {
    return this.http.post<Cine>(this.api, cine);
  }

  actualizar(cine: Cine) {
    return this.http.put<Cine>(this.api, cine);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}