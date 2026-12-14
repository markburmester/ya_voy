import { cancelarAvisosDelPlan, type ProgramadorAvisos } from '@/avisos/avisosPlan';
import type { Repositorio } from '@/datos/repositorio';
import type { CierreRevision } from '@/datos/tipos';

export async function terminarRevisionDelPlan(args: {
  repo: Repositorio;
  programador: ProgramadorAvisos;
  planId: number;
  cierre: CierreRevision;
  ahora: number;
}): Promise<'ok' | 'error'> {
  const { repo, programador, planId, cierre, ahora } = args;
  try {
    await repo.planes.cerrarRevision(planId, cierre, ahora);
  } catch (error) {
    console.error(error);
    return 'error';
  }
  try {
    await cancelarAvisosDelPlan(programador);
  } catch (error) {
    console.error(error);
  }
  return 'ok';
}
