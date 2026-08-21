export function payloadQrYape(idCompra: string, monto: number): string {
  return `YAPE-SIM:${idCompra}:${monto.toFixed(2)}`;
}