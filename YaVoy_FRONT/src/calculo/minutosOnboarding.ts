export const MINUTOS_MIN = 1;
export const MINUTOS_MAX = 180;
export const SALTOS = [-5, -1, 1, 5] as const;

export function ajustarMinutos(actual: number, salto: number): number {
  return Math.min(MINUTOS_MAX, Math.max(MINUTOS_MIN, actual + salto));
}
