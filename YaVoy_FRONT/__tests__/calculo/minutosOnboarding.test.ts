import { ajustarMinutos, MINUTOS_MAX, MINUTOS_MIN, SALTOS } from '@/calculo/minutosOnboarding';

describe('ajustarMinutos', () => {
  it('suma y resta dentro del intervalo', () => {
    expect(ajustarMinutos(10, 5)).toBe(15);
    expect(ajustarMinutos(10, -1)).toBe(9);
  });

  it('se detiene en los límites', () => {
    expect(ajustarMinutos(178, 5)).toBe(180);
    expect(ajustarMinutos(3, -5)).toBe(1);
    expect(ajustarMinutos(1, -1)).toBe(1);
    expect(ajustarMinutos(180, 1)).toBe(180);
  });

  it('limita un valor de partida fuera de rango', () => {
    expect(ajustarMinutos(500, 1)).toBe(MINUTOS_MAX);
    expect(ajustarMinutos(500, -5)).toBe(MINUTOS_MAX);
    expect(ajustarMinutos(0, -1)).toBe(MINUTOS_MIN);
    expect(ajustarMinutos(0, 1)).toBe(MINUTOS_MIN);
  });

  it('expone los saltos del stepper', () => {
    expect([...SALTOS]).toEqual([-5, -1, 1, 5]);
  });
});
