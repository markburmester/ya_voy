import type { Repositorio } from '@/datos/repositorio';
import type { Plan } from '@/datos/tipos';
import { armarAvisos, type AvisoProgramable } from '@/avisos/programacion';

export type EstadoPermisos = { notificaciones: boolean; alarmasExactas: boolean };

export interface GestorPermisos {
  consultar(): Promise<EstadoPermisos>;
  pedir(): Promise<EstadoPermisos>;
}

export interface ProgramadorAvisos {
  programar(aviso: AvisoProgramable): Promise<void>;
  cancelarTodos(): Promise<void>;
}

export type ResultadoAvisos =
  | { estado: 'programados'; cantidad: number; alarmasExactas: boolean }
  | { estado: 'sin-permiso' }
  | { estado: 'error' };

export function permisosCompletos(estado: EstadoPermisos): boolean {
  return estado.notificaciones && estado.alarmasExactas;
}

export async function programarAvisosDelPlan(args: {
  plan: Plan;
  repo: Repositorio;
  programador: ProgramadorAvisos;
  permisos: GestorPermisos;
  ahora: number;
}): Promise<ResultadoAvisos> {
  const { plan, repo, programador, permisos, ahora } = args;

  let estado: EstadoPermisos;
  try {
    estado = await permisos.consultar();
  } catch (error) {
    console.error(error);
    estado = { notificaciones: false, alarmasExactas: false };
  }

  if (!estado.notificaciones) {
    try {
      await programador.cancelarTodos();
    } catch (error) {
      console.error(error);
    }
    return { estado: 'sin-permiso' };
  }

  let avisos: AvisoProgramable[];
  try {
    const ajustes = await repo.ajustes.leer();
    const destino = await repo.destinos.obtener(plan.destinoId);
    if (destino === null) {
      throw new Error(`El destino ${plan.destinoId} del plan no existe`);
    }
    avisos = armarAvisos({
      planId: plan.id,
      horaPlan: plan.horaPlan,
      margenMin: ajustes.margenMin,
      trayectoMin: destino.trayectoMin,
      colchonMin: destino.colchonMin,
      preavisoMin: ajustes.preavisoMin,
      tareas: plan.tareas.map((tarea) => ({ nombre: tarea.nombre, duracionMin: tarea.duracionMin })),
      ahora,
    });
  } catch (error) {
    console.error(error);
    return { estado: 'error' };
  }

  try {
    await programador.cancelarTodos();
    for (const aviso of avisos) {
      await programador.programar(aviso);
    }
  } catch (error) {
    console.error(error);
    try {
      await programador.cancelarTodos();
    } catch (errorLimpieza) {
      console.error(errorLimpieza);
    }
    return { estado: 'error' };
  }

  return { estado: 'programados', cantidad: avisos.length, alarmasExactas: estado.alarmasExactas };
}

export async function cancelarAvisosDelPlan(programador: ProgramadorAvisos): Promise<void> {
  await programador.cancelarTodos();
}
