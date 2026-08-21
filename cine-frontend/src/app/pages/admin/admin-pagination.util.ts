export const TAMANO_PAGINA_ADMIN = 10;
export const TAMANO_PAGINA_ASIENTOS = 15;

export class PaginacionAdmin {
  paginaActual = 1;

  constructor(private readonly tamano: number = TAMANO_PAGINA_ADMIN) {}

  totalPaginas(total: number): number {
    return Math.max(1, Math.ceil(total / this.tamano));
  }

  rangoInicio(total: number): number {
    if (total === 0) return 0;
    return (this.paginaActual - 1) * this.tamano + 1;
  }

  rangoFin(total: number): number {
    return Math.min(this.paginaActual * this.tamano, total);
  }

  paginar<T>(items: T[]): T[] {
    const inicio = (this.paginaActual - 1) * this.tamano;
    return items.slice(inicio, inicio + this.tamano);
  }

  ajustar(total: number): void {
    if (this.paginaActual > this.totalPaginas(total)) {
      this.paginaActual = this.totalPaginas(total);
    }
    if (this.paginaActual < 1) {
      this.paginaActual = 1;
    }
  }

  reiniciar(): void {
    this.paginaActual = 1;
  }

  anterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
    }
  }

  siguiente(total: number): void {
    if (this.paginaActual < this.totalPaginas(total)) {
      this.paginaActual++;
    }
  }

  irAPaginaDeIndice(indice: number): void {
    if (indice < 0) return;
    this.paginaActual = Math.floor(indice / this.tamano) + 1;
  }
}