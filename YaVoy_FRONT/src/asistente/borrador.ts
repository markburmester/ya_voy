import type { DatosPlan, Plan } from '@/datos/tipos';

export type Borrador = {
  planId: number | null;
  nombre: string | null;
  horaPlan: number | null;
  destinoId: number | null;
  tareas: DatosPlan['tareas'];
};

export const BORRADOR_VACIO: Borrador = {
  planId: null,
  nombre: null,
  horaPlan: null,
  destinoId: null,
  tareas: [],
};

export type AccionBorrador =
  | { tipo: 'fijarHoraYNombre'; horaPlan: number; nombre: string | null }
  | { tipo: 'fijarDestino'; destinoId: number }
  | { tipo: 'fijarTareas'; tareas: DatosPlan['tareas'] }
  | { tipo: 'cargarPlan'; plan: Plan }
  | { tipo: 'reiniciar' };

export function reducirBorrador(borrador: Borrador, accion: AccionBorrador): Borrador {
  switch (accion.tipo) {
    case 'fijarHoraYNombre':
      return { ...borrador, horaPlan: accion.horaPlan, nombre: accion.nombre };
    case 'fijarDestino':
      return { ...borrador, destinoId: accion.destinoId };
    case 'fijarTareas':
      return { ...borrador, tareas: accion.tareas };
    case 'cargarPlan':
      return {
        planId: accion.plan.id,
        nombre: accion.plan.nombre,
        horaPlan: accion.plan.horaPlan,
        destinoId: accion.plan.destinoId,
        tareas: accion.plan.tareas.map(({ tareaId, duracionMin }) => ({ tareaId, duracionMin })),
      };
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
