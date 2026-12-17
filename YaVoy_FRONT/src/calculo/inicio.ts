import { revisionDisponible } from '@/calculo/revision';

export type DestinoInicio = 'onboarding' | 'revision' | 'planActivo' | 'sinPlan';

export function decidirInicio(entrada: {
  onboardingHecho: boolean;
  planActivo: { horaPlan: number } | null;
  ahora: number;
}): DestinoInicio {
  if (!entrada.onboardingHecho) {
    return 'onboarding';
  }
  if (entrada.planActivo === null) {
    return 'sinPlan';
  }
  return revisionDisponible(entrada.planActivo.horaPlan, entrada.ahora) ? 'revision' : 'planActivo';
}
