import {
  estimarPesimista,
  type Diferencia,
  type Medicion as MedicionEstimada,
} from '@/calculo/estimacion';
import { MINUTOS_MAX } from '@/calculo/minutosOnboarding';
import type { Medicion as MedicionGuardada, Tarea } from '@/datos/tipos';

export type FilaPerfil = {
  id: number;
  nombre: string;
  predefinida: boolean;
  estimacionMin: number;
  pesimistaMin: number;
  diferencia: Diferencia | null;
};

export function armarFilasPerfil(
  tareas: readonly Tarea[],
  medicionesPorTarea: ReadonlyMap<number, readonly MedicionGuardada[]>,
): FilaPerfil[] {
  return tareas.map((tarea) => {
    const guardadas = medicionesPorTarea.get(tarea.id) ?? [];
    const mediciones: MedicionEstimada[] = guardadas.map((medicion) => ({
      minutos: medicion.minutos,
      medidaEn: new Date(medicion.medidaEn).toISOString(),
    }));
    const { minutos, diferencia } = estimarPesimista(tarea.estimacionMin, mediciones);
    return {
      id: tarea.id,
      nombre: tarea.nombre,
      predefinida: tarea.predefinida,
      estimacionMin: tarea.estimacionMin,
      pesimistaMin: minutos,
      diferencia,
    };
  });
}

export type EdicionValida = { nombre: string; estimacionMin: number };
export type ResultadoEdicion =
  | { ok: true; valor: EdicionValida }
  | { ok: false; error: 'nombreVacio' | 'minutosInvalidos' };

const SOLO_DIGITOS = /^\d+$/;

export function validarEdicion(nombre: string, minutos: string): ResultadoEdicion {
  const nombreLimpio = nombre.trim();
  const minutosLimpios = minutos.trim();
  const estimacionMin = SOLO_DIGITOS.test(minutosLimpios) ? Number(minutosLimpios) : NaN;
  const minutosValidos =
    Number.isSafeInteger(estimacionMin) && estimacionMin > 0 && estimacionMin <= MINUTOS_MAX;

  if (nombreLimpio === '') {
    return { ok: false, error: 'nombreVacio' };
  }
  if (!minutosValidos) {
    return { ok: false, error: 'minutosInvalidos' };
  }
  return { ok: true, valor: { nombre: nombreLimpio, estimacionMin } };
}
