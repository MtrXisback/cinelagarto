export const MINUTOS_APARTADO = 10;

export type MetodoPago = 'TARJETA' | 'YAPE';

export const METODOS_PAGO: { id: MetodoPago; label: string; hint: string }[] = [
  { id: 'TARJETA', label: 'Tarjeta', hint: 'Visa, Mastercard, Amex' },
  { id: 'YAPE', label: 'Yape', hint: 'Escanea el QR simulado' }
];