import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Asiento } from '../../models';

@Injectable({ providedIn: 'root' })
export class AsientoService {
  private readonly api = `${environment.apiUrl}/cine/asientos`;

  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Asiento[]>(this.api);
  }

  buscarPorSala(idSala: number) {
    return this.http.get<Asiento[]>(`${this.api}/buscar`, {
      params: { idSala: idSala.toString() }
    });
  }

  crear(asiento: Asiento) {
    return this.http.post<Asiento>(this.api, asiento);
  }

  actualizar(asiento: Asiento) {
    return this.http.put<Asiento>(this.api, asiento);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}