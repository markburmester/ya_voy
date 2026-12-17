import { decidirInicio } from '@/calculo/inicio';

const H = 1_800_000_000_000;
const HORA = 3_600_000;

describe('decidirInicio', () => {
  it('lleva al onboarding si no está hecho, haya o no plan', () => {
    expect(decidirInicio({ onboardingHecho: false, planActivo: null, ahora: H })).toBe('onboarding');
    expect(decidirInicio({ onboardingHecho: false, planActivo: { horaPlan: H + 1 }, ahora: H })).toBe('onboarding');
    expect(decidirInicio({ onboardingHecho: false, planActivo: { horaPlan: H - HORA }, ahora: H })).toBe('onboarding');
  });

  it('se queda en el inicio sin plan activo', () => {
    expect(decidirInicio({ onboardingHecho: true, planActivo: null, ahora: H })).toBe('sinPlan');
  });

  it('abre el plan activo antes de su hora', () => {
    expect(decidirInicio({ onboardingHecho: true, planActivo: { horaPlan: H + 1 }, ahora: H })).toBe('planActivo');
  });

  it('abre la revisión desde la hora del plan', () => {
    expect(decidirInicio({ onboardingHecho: true, planActivo: { horaPlan: H }, ahora: H })).toBe('revision');
    expect(decidirInicio({ onboardingHecho: true, planActivo: { horaPlan: H - 1 }, ahora: H })).toBe('revision');
    expect(decidirInicio({ onboardingHecho: true, planActivo: { horaPlan: H - 2 * HORA }, ahora: H })).toBe('revision');
  });
});
