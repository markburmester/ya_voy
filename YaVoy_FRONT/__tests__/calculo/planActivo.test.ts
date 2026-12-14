import { armarPlanActivo, formatearCuentaAtras } from '@/calculo/planActivo';

const hora = (h: number, m: number, s = 0) => new Date(2026, 11, 14, h, m, s).getTime();
const tareas = [
  { tareaId: 1, nombre: 'Ducha', duracionMin: 30 },
  { tareaId: 2, nombre: 'Vestirse', duracionMin: 20 },
];
const base = { horaPlan: hora(20, 0), margenMin: 10, trayectoMin: 15, colchonMin: 5, tareas };
const vista = (ahora: number) => armarPlanActivo({ ...base, ahora });

describe('armarPlanActivo: fases', () => {
  it.each([
    [hora(18, 39, 59), 'antes'],
    [hora(18, 40), 'preparando'],
    [hora(19, 9, 59), 'preparando'],
    [hora(19, 10), 'preparando'],
    [hora(19, 29, 59), 'preparando'],
    [hora(19, 30), 'salida'],
    [hora(19, 59, 59), 'salida'],
    [hora(20, 0), 'pasado'],
  ])('ahora %p -> %s', (ahora, fase) => {
    expect(vista(ahora).fase).toBe(fase);
  });

  it('la frontera pertenece a la tarea que empieza', () => {
    expect(vista(hora(18, 40)).actual?.nombre).toBe('Ducha');
    expect(vista(hora(19, 9, 59)).actual?.nombre).toBe('Ducha');
    expect(vista(hora(19, 10)).actual?.nombre).toBe('Vestirse');
    expect(vista(hora(19, 29, 59)).actual?.nombre).toBe('Vestirse');
  });

  it('da las horas del horario', () => {
    const v = vista(hora(10, 0));
    expect([v.horaPlan, v.horaEmpezar, v.horaSalida]).toEqual(['20:00', '18:40', '19:30']);
  });
});

describe('armarPlanActivo: tiempos y filas', () => {
  it('antes', () => {
    const v = vista(hora(18, 30));
    expect(v.msParaEmpezar).toBe(10 * 60_000);
    expect(v.msParaSalir).toBe(60 * 60_000);
    expect(v.msParaElPlan).toBeNull();
    expect(v.actual).toBeNull();
    expect(v.siguiente).toBeNull();
    expect(v.filas.map((f) => f.estado)).toEqual(['pendiente', 'pendiente']);
  });

  it('preparando con siguiente', () => {
    const v = vista(hora(19, 0));
    expect(v.msParaEmpezar).toBeNull();
    expect(v.msParaSalir).toBe(30 * 60_000);
    expect(v.msParaElPlan).toBeNull();
    expect(v.actual).toEqual({ nombre: 'Ducha', msRestantes: 10 * 60_000 });
    expect(v.siguiente).toEqual({ nombre: 'Vestirse', msParaEmpezar: 10 * 60_000 });
    expect(v.filas.map((f) => f.estado)).toEqual(['actual', 'pendiente']);
    expect(v.filas[0]).toMatchObject({ inicio: '18:40', fin: '19:10', duracionMin: 30 });
  });

  it('preparando en la última tarea', () => {
    const v = vista(hora(19, 20));
    expect(v.actual).toEqual({ nombre: 'Vestirse', msRestantes: 10 * 60_000 });
    expect(v.siguiente).toBeNull();
    expect(v.filas.map((f) => f.estado)).toEqual(['hecha', 'actual']);
  });

  it('salida', () => {
    const v = vista(hora(19, 45));
    expect(v.msParaEmpezar).toBeNull();
    expect(v.msParaSalir).toBeNull();
    expect(v.msParaElPlan).toBe(15 * 60_000);
    expect(v.actual).toBeNull();
    expect(v.filas.map((f) => f.estado)).toEqual(['hecha', 'hecha']);
  });

  it('pasado', () => {
    const v = vista(hora(21, 0));
    expect([v.msParaEmpezar, v.msParaSalir, v.msParaElPlan, v.actual, v.siguiente]).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(v.filas.map((f) => f.estado)).toEqual(['hecha', 'hecha']);
  });
});

describe('armarPlanActivo: casos límite', () => {
  it('sin margen, trayecto ni colchón no hay fase salida', () => {
    const entrada = { ...base, margenMin: 0, trayectoMin: 0, colchonMin: 0 };
    expect(armarPlanActivo({ ...entrada, ahora: hora(19, 59, 59) }).fase).toBe('preparando');
    expect(armarPlanActivo({ ...entrada, ahora: hora(20, 0) }).fase).toBe('pasado');
  });

  it('una tarea de 0 min nunca es actual', () => {
    const entrada = {
      ...base,
      tareas: [
        { tareaId: 1, nombre: 'A', duracionMin: 10 },
        { tareaId: 2, nombre: 'Cero', duracionMin: 0 },
        { tareaId: 3, nombre: 'B', duracionMin: 10 },
      ],
    };
    // empezar 19:10, A 19:10-19:20, Cero 19:20, B 19:20-19:30
    for (const ahora of [hora(19, 10), hora(19, 15), hora(19, 20), hora(19, 25)]) {
      expect(armarPlanActivo({ ...entrada, ahora }).actual?.nombre).not.toBe('Cero');
    }
    const enA = armarPlanActivo({ ...entrada, ahora: hora(19, 15) });
    expect(enA.siguiente?.nombre).toBe('Cero');
    expect(armarPlanActivo({ ...entrada, ahora: hora(19, 20) }).filas.map((f) => f.estado)).toEqual([
      'hecha',
      'hecha',
      'actual',
    ]);
  });

  it('sin minutos de tareas no hay fase preparando', () => {
    const entrada = { ...base, tareas: [{ tareaId: 1, nombre: 'Cero', duracionMin: 0 }] };
    expect(armarPlanActivo({ ...entrada, ahora: hora(19, 29, 59) }).fase).toBe('antes');
    expect(armarPlanActivo({ ...entrada, ahora: hora(19, 30) }).fase).toBe('salida');
  });

  it('muy anterior y muy posterior', () => {
    expect(vista(hora(0, 0) - 30 * 86_400_000).fase).toBe('antes');
    expect(vista(hora(0, 0) + 30 * 86_400_000).fase).toBe('pasado');
  });

  it('propaga el RangeError de calcularHorario y no muta la entrada', () => {
    expect(() => armarPlanActivo({ ...base, margenMin: -1, ahora: 0 })).toThrow(RangeError);
    expect(() => armarPlanActivo({ ...base, horaPlan: NaN, ahora: 0 })).toThrow(RangeError);
    const copia = JSON.stringify(base);
    vista(hora(19, 0));
    expect(JSON.stringify(base)).toBe(copia);
  });
});

describe('formatearCuentaAtras', () => {
  it.each([
    [0, '00:00'],
    [1, '00:01'],
    [59_000, '00:59'],
    [65_000, '01:05'],
    [3_599_000, '59:59'],
    [3_600_000, '1:00:00'],
    [3_900_000, '1:05:00'],
    [-5000, '00:00'],
  ])('%p -> %s', (ms, texto) => {
    expect(formatearCuentaAtras(ms)).toBe(texto);
  });

  it('lanza RangeError con NaN e Infinity', () => {
    expect(() => formatearCuentaAtras(NaN)).toThrow(RangeError);
    expect(() => formatearCuentaAtras(Infinity)).toThrow(RangeError);
  });
});
