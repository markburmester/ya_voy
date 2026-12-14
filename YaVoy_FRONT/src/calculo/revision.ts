import { RANGOS } from '@/calculo/ajustes';
import { MINUTOS_MAX, MINUTOS_MIN } from '@/calculo/minutosOnboarding';

export const RANGO_MINUTOS_TARDE = { minimo: 1, maximo: 240 } as const;
export const MINUTOS_TARDE_INICIAL = 5;

export type Puntualidad =
  | { estado: 'sinResponder' }
  | { estado: 'aTiempo' }
  | { estado: 'tarde'; minutos: number };

export type EntradaCierre = {
  previstas: readonly { tareaId: number; duracionMin: number }[];
  editadas: Readonly<Record<number, number>>;
  puntualidad: Puntualidad;
  trayectoActualMin: number;
  trayectoNuevoMin: number;
};

export type CierreRevision = {
  minutosTarde: number;
  mediciones: { tareaId: number; minutos: number }[];
  trayectoMin: number | null;
};

function enRango(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

export function revisionDisponible(horaPlan: number, ahora: number): boolean {
  return ahora >= horaPlan;
}

export function ajustarMinutosTarde(actual: number, salto: number): number {
  return Math.min(
    RANGO_MINUTOS_TARDE.maximo,
    Math.max(RANGO_MINUTOS_TARDE.minimo, actual + salto),
  );
}

function minutosTardeDe(puntualidad: Puntualidad): number {
  switch (puntualidad.estado) {
    case 'aTiempo':
      return 0;
    case 'tarde':
      if (!enRango(puntualidad.minutos, RANGO_MINUTOS_TARDE.minimo, RANGO_MINUTOS_TARDE.maximo)) {
        throw new RangeError(`Minutos de retraso fuera de rango: ${puntualidad.minutos}`);
      }
      return puntualidad.minutos;
    case 'sinResponder':
      throw new RangeError('Falta responder si llegaste a tiempo');
  }
}

export function armarCierreRevision(entrada: EntradaCierre): CierreRevision {
  const minutosTarde = minutosTardeDe(entrada.puntualidad);

  const idsPrevistos = new Set(entrada.previstas.map((t) => t.tareaId));
  for (const clave of Object.keys(entrada.editadas)) {
    if (!idsPrevistos.has(Number(clave))) {
      throw new RangeError(`La tarea ${clave} no está en el plan`);
    }
  }

  const mediciones: CierreRevision['mediciones'] = [];
  for (const tarea of entrada.previstas) {
    const minutos = entrada.editadas[tarea.tareaId];
    if (minutos === undefined) {
      continue;
    }
    if (!enRango(minutos, MINUTOS_MIN, MINUTOS_MAX)) {
      throw new RangeError(`Minutos de la tarea ${tarea.tareaId} fuera de rango: ${minutos}`);
    }
    if (minutos !== tarea.duracionMin) {
      mediciones.push({ tareaId: tarea.tareaId, minutos });
    }
  }

  const { minimo, maximo } = RANGOS.trayectoMin;
  if (!enRango(entrada.trayectoNuevoMin, minimo, maximo)) {
    throw new RangeError(`Trayecto fuera de rango: ${entrada.trayectoNuevoMin}`);
  }
  const trayectoMin =
    entrada.trayectoNuevoMin !== entrada.trayectoActualMin ? entrada.trayectoNuevoMin : null;

  return { minutosTarde, mediciones, trayectoMin };
}
