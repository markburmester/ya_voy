import {
  armarResultado,
  type EntradaResultado,
  formatearHora,
} from '@/calculo/pasoResultado';

const HORA_PLAN = new Date(2026, 11, 9, 20, 0).getTime();

const TAREAS = [
  { tareaId: 1, nombre: 'Ducha', duracionMin: 30 },
  { tareaId: 2, nombre: 'Vestirse', duracionMin: 20 },
  { tareaId: 3, nombre: 'Bolso', duracionMin: 15 },
];

function entrada(sobrescribir: Partial<EntradaResultado> = {}): EntradaResultado {
  return {
    horaPlan: HORA_PLAN,
    margenMin: 10,
    trayectoMin: 25,
    colchonMin: 5,
    tareas: TAREAS,
    ahora: new Date(2026, 11, 9, 17, 0).getTime(),
    ...sobrescribir,
  };
}

describe('formatearHora', () => {
  it('devuelve HH:mm con ceros a la izquierda', () => {
    expect(formatearHora(new Date(2026, 11, 9, 7, 5))).toBe('07:05');
    expect(formatearHora(new Date(2026, 11, 9, 18, 40))).toBe('18:40');
    expect(formatearHora(new Date(2026, 11, 9, 0, 20))).toBe('00:20');
  });

  it('ignora los segundos sin redondear', () => {
    expect(formatearHora(new Date(2026, 11, 9, 23, 59, 59))).toBe('23:59');
  });

  it('acepta número y Date con el mismo resultado', () => {
    const fecha = new Date(2026, 11, 9, 18, 40);
    expect(formatearHora(fecha.getTime())).toBe(formatearHora(fecha));
  });

  it('una fecha inválida lanza RangeError', () => {
    expect(() => formatearHora(Number.NaN)).toThrow(RangeError);
    expect(() => formatearHora(new Date('no es una fecha'))).toThrow(RangeError);
  });
});

describe('armarResultado', () => {
  it('vista base: salida, empezar y filas con sus horas', () => {
    const vista = armarResultado(entrada());
    expect(vista.horaPlan).toBe('20:00');
    expect(vista.horaSalida).toBe('19:20');
    expect(vista.horaEmpezar).toBe('18:15');
    expect(vista.filas).toEqual([
      { tareaId: 1, nombre: 'Ducha', duracionMin: 30, inicio: '18:15', fin: '18:45' },
      { tareaId: 2, nombre: 'Vestirse', duracionMin: 20, inicio: '18:45', fin: '19:05' },
      { tareaId: 3, nombre: 'Bolso', duracionMin: 15, inicio: '19:05', fin: '19:20' },
    ]);
  });

  it('con las tareas en otro orden cambian las filas y no las horas de empezar ni salir', () => {
    const base = armarResultado(entrada());
    const invertida = armarResultado(entrada({ tareas: [...TAREAS].reverse() }));
    expect(invertida.horaEmpezar).toBe(base.horaEmpezar);
    expect(invertida.horaSalida).toBe(base.horaSalida);
    expect(invertida.filas.map((f) => f.tareaId)).toEqual([3, 2, 1]);
    expect(invertida.filas[0]).toEqual({
      tareaId: 3,
      nombre: 'Bolso',
      duracionMin: 15,
      inicio: '18:15',
      fin: '18:30',
    });
  });

  it('ya vas tarde se decide por la hora de empezar frente a ahora', () => {
    const empezar = new Date(2026, 11, 9, 18, 15).getTime();
    expect(armarResultado(entrada({ ahora: new Date(2026, 11, 9, 18, 40).getTime() })).yaTarde).toBe(true);
    expect(armarResultado(entrada({ ahora: empezar })).yaTarde).toBe(false);
    expect(armarResultado(entrada({ ahora: empezar - 60_000 })).yaTarde).toBe(false);
    expect(armarResultado(entrada({ ahora: empezar + 1 })).yaTarde).toBe(true);
  });

  it('con el mismo ahora da el mismo resultado y no muta la entrada', () => {
    const e = entrada();
    const copia = structuredClone(e);
    expect(armarResultado(e)).toEqual(armarResultado(e));
    expect(e).toEqual(copia);
  });

  it('un margen negativo o una duración no entera lanzan RangeError', () => {
    expect(() => armarResultado(entrada({ margenMin: -1 }))).toThrow(RangeError);
    expect(() =>
      armarResultado(entrada({ tareas: [{ tareaId: 1, nombre: 'Ducha', duracionMin: 2.5 }] })),
    ).toThrow(RangeError);
  });
});
