export interface Cine {
  idCine?: number;
  nombreCine: string;
  direccion: string;
  ciudad: string;
}

export interface Sala {
  idSala?: number;
  numSala: string;
  capacidad: number;
  tipoPantalla: string;
  idCine: number;
}

export interface Pelicula {
  idPeli?: number;
  nombrePeli: string;
  categoria: string;
  clasificacion: string;
  calificacion: string;
  anio: string;
  urlImagen?: string;
  destacada?: boolean;
  ordenDestacado?: number;
}

export interface Funcion {
  idFuncion?: number;
  idPeli: number;
  idSala: number;
  fechaHora: string;
  precio: number;
  estado: string;
}

export interface Asiento {
  idAsiento?: number;
  fila: string;
  numero: number;
  tipoAsiento: string;
  idSala: number;
}

export interface Reserva {
  idReserva?: number;
  idFuncion: number;
  idAsiento: number;
  nombreCliente: string;
  emailCliente?: string;
  documentoCliente?: string;
  fechaReserva?: string;
  precioTotal?: number;
  estado?: string;
  idCompra?: string;
  fechaValidacion?: string;
  fechaExpiracion?: string;
  fechaPago?: string;
  metodoPago?: string;
}

export interface CompraCheckout {
  idCompra: string;
  idFuncion: number;
  idPeli?: number;
  nombrePelicula?: string;
  fechaHoraFuncion?: string;
  nombreCliente: string;
  emailCliente?: string;
  cantidadEntradas: number;
  precioTotalCompra: number;
  estadoCompra: string;
  fechaReserva?: string;
  fechaExpiracion?: string;
  segundosRestantes: number;
  expirada: boolean;
  pagable: boolean;
  entradas: EntradaValidacion[];
}

export interface PagoCompraRequest {
  metodoPago: string;
}

export interface EntradaValidacion {
  idReserva?: number;
  idAsiento: number;
  fila?: string;
  numero?: number;
  estado?: string;
}

export interface CompraValidacion {
  idCompra: string;
  resultado: 'ADMISIBLE' | 'ADMITIDA' | 'YA_UTILIZADA' | 'CANCELADA' | 'NO_ENCONTRADA';
  admisible: boolean;
  mensaje: string;
  nombreCliente: string;
  emailCliente?: string;
  cantidadEntradas: number;
  precioTotalCompra: number;
  idFuncion: number;
  nombrePelicula?: string;
  fechaHoraFuncion?: string;
  fechaReserva?: string;
  fechaValidacion?: string;
  entradas: EntradaValidacion[];
}

export interface ReservaLoteRequest {
  idFuncion: number;
  idAsientos: number[];
  nombreCliente: string;
  emailCliente?: string;
  documentoCliente?: string;
}

export interface ReservaLoteResponse {
  idCompra: string;
  idFuncion: number;
  cantidadEntradas: number;
  precioTotalCompra: number;
  estadoCompra?: string;
  fechaExpiracion?: string;
  segundosRestantes?: number;
  reservas: Reserva[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegistroRequest {
  nombre: string;
  email: string;
  password: string;
  rol?: string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  idUsuario: number;
  nombre: string;
  email: string;
  rol: string;
}

export interface UsuarioSesion {
  token: string;
  idUsuario: number;
  nombre: string;
  email: string;
  rol: string;
}