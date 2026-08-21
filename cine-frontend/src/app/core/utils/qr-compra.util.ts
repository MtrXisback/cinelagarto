const PREFIJO_QR = 'LAGARTO:';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function payloadQrCompra(idCompra: string): string {
  return `${PREFIJO_QR}${idCompra}`;
}

export function extraerIdCompraDesdeQr(texto: string): string | null {
  const limpio = texto.trim();
  if (!limpio) return null;

  if (limpio.startsWith(PREFIJO_QR)) {
    const id = limpio.slice(PREFIJO_QR.length).trim();
    return UUID_REGEX.test(id) ? id : null;
  }

  return UUID_REGEX.test(limpio) ? limpio : null;
}