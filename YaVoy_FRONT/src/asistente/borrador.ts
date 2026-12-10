import type { DatosPlan } from '@/datos/tipos';

export type Borrador = {
  nombre: string | null;
  horaPlan: number | null;
  destinoId: number | null;
  tareas: DatosPlan['tareas'];
};

export const BORRADOR_VACIO: Borrador = {
  nombre: null,
  horaPlan: null,
  destinoId: null,
  tareas: [],
};

export type AccionBorrador =
  | { tipo: 'fijarHoraYNombre'; horaPlan: number; nombre: string | null }
  | { tipo: 'fijarDestino'; destinoId: number }
  | { tipo: 'fijarTareas'; tareas: DatosPlan['tareas'] }
  | { tipo: 'reiniciar' };

export function reducirBorrador(borrador: Borrador, accion: AccionBorrador): Borrador {
  switch (accion.tipo) {
    case 'fijarHoraYNombre':
      return { ...borrador, horaPlan: accion.horaPlan, nombre: accion.nombre };
    case 'fijarDestino':
      return { ...borrador, destinoId: accion.destinoId };
    case 'fijarTareas':
      return { ...borrador, tareas: accion.tareas };
    case 'reiniciar':
      return BORRADOR_VACIO;
  }
}

export function aDatosPlan(borrador: Borrador): DatosPlan | null {
  if (borrador.horaPlan === null || borrador.destinoId === null || borrador.tareas.length === 0) {
    return null;
  }
  return {
    nombre: borrador.nombre,
    horaPlan: borrador.horaPlan,
    destinoId: borrador.destinoId,
    tareas: borrador.tareas,
  };
}
