import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  CompraCheckout,
  CompraValidacion,
  PagoCompraRequest,
  Reserva,
  ReservaLoteRequest,
  ReservaLoteResponse
} from '../../models';

@Injectable({ providedIn: 'root' })
export class ReservaService {
  private readonly api = `${environment.apiUrl}/cine/reservas`;

  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Reserva[]>(this.api);
  }

  crear(reserva: Reserva) {
    return this.http.post<Reserva>(this.api, reserva);
  }

  crearLote(lote: ReservaLoteRequest) {
    return this.http.post<ReservaLoteResponse>(`${this.api}/lote`, lote);
  }

  cancelarLote(idCompra: string) {
    return this.http.put<ReservaLoteResponse>(`${this.api}/lote/${idCompra}/cancelar`, {});
  }

  obtenerCheckout(idCompra: string) {
    return this.http.get<CompraCheckout>(`${this.api}/compra/${idCompra}/checkout`);
  }

  pagarCompra(idCompra: string, pago: PagoCompraRequest) {
    return this.http.post<CompraCheckout>(`${this.api}/compra/${idCompra}/pagar`, pago);
  }

  consultarCompra(idCompra: string) {
    return this.http.get<CompraValidacion>(`${this.api}/compra/${idCompra}/consultar`);
  }

  validarCompra(idCompra: string) {
    return this.http.put<CompraValidacion>(`${this.api}/compra/${idCompra}/validar`, {});
  }

  asientosOcupados(idFuncion: number) {
    return this.http.get<number[]>(`${this.api}/asientos-ocupados`, {
      params: { idFuncion: idFuncion.toString() }
    });
  }

  cancelar(id: number) {
    return this.http.put<Reserva>(`${this.api}/${id}/cancelar`, {});
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}