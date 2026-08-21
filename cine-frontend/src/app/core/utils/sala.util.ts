import { Sala } from '../../models';

type SalaApi = Sala & {
  cine?: { idCine?: number };
};

export function idCineDeSala(sala: Sala | undefined): number | null {
  if (!sala) return null;
  if (sala.idCine != null && sala.idCine > 0) return sala.idCine;
  const anidado = (sala as SalaApi).cine?.idCine;
  return anidado != null && anidado > 0 ? anidado : null;
}

export function normalizarSala(sala: SalaApi): Sala {
  const idCine = idCineDeSala(sala);
  return {
    idSala: sala.idSala,
    numSala: sala.numSala,
    capacidad: sala.capacidad,
    tipoPantalla: sala.tipoPantalla,
    idCine: idCine ?? 0
  };
}