import { cancelarAvisosDelPlan, type ProgramadorAvisos } from '@/avisos/avisosPlan';
import type { Repositorio } from '@/datos/repositorio';

export async function cancelarPlanActivo(args: {
  repo: Repositorio;
  programador: ProgramadorAvisos;
  planId: number;
}): Promise<'ok' | 'error' | 'avisosNoQuitados'> {
  const { repo, programador, planId } = args;
  try {
    await repo.planes.cancelar(planId);
  } catch (error) {
    console.error(error);
    return 'error';
  }
  try {
    await cancelarAvisosDelPlan(programador);
  } catch (error) {
    console.error(error);
    return 'avisosNoQuitados';
  }
  return 'ok';
}
