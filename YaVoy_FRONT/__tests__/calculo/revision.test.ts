import {
  ajustarMinutosTarde,
  armarCierreRevision,
  revisionDisponible,
  type EntradaCierre,
} from '@/calculo/revision';

const H = 1_800_000_000_000;

const base: EntradaCierre = {
  previstas: [
    { tareaId: 1, duracionMin: 30 },
    { tareaId: 2, duracionMin: 20 },
    { tareaId: 3, duracionMin: 15 },
  ],
  editadas: {},
  puntualidad: { estado: 'aTiempo' },
  trayectoActualMin: 25,
  trayectoNuevoMin: 25,
};

describe('revisionDisponible', () => {
  it('solo desde la hora del plan', () => {
    expect(revisionDisponible(H, H - 1)).toBe(false);
    expect(revisionDisponible(H, H)).toBe(true);
    expect(revisionDisponible(H, H + 3_600_000)).toBe(true);
  });
});

describe('armarCierreRevision', () => {
  it('solo mide las tareas cambiadas y respeta el orden de previstas', () => {
    const cierre = armarCierreRevision({ ...base, editadas: { 3: 15, 2: 28 } });
    expect(cierre.mediciones).toEqual([{ tareaId: 2, minutos: 28 }]);
    const dos = armarCierreRevision({ ...base, editadas: { 3: 10, 1: 31 } });
    expect(dos.mediciones).toEqual([
      { tareaId: 1, minutos: 31 },
      { tareaId: 3, minutos: 10 },
    ]);
    expect(armarCierreRevision(base).mediciones).toEqual([]);
  });

  it('puntualidad', () => {
    expect(armarCierreRevision(base).minutosTarde).toBe(0);
    expect(
      armarCierreRevision({ ...base, puntualidad: { estado: 'tarde', minutos: 12 } }).minutosTarde,
    ).toBe(12);
    expect(() => armarCierreRevision({ ...base, puntualidad: { estado: 'sinResponder' } })).toThrow(
      RangeError,
    );
    for (const minutos of [0, 241, 3.5]) {
      expect(() =>
        armarCierreRevision({ ...base, puntualidad: { estado: 'tarde', minutos } }),
      ).toThrow(RangeError);
    }
  });

  it('trayecto', () => {
    expect(armarCierreRevision(base).trayectoMin).toBeNull();
    expect(armarCierreRevision({ ...base, trayectoNuevoMin: 40 }).trayectoMin).toBe(40);
    expect(armarCierreRevision({ ...base, trayectoNuevoMin: 0 }).trayectoMin).toBe(0);
    for (const trayectoNuevoMin of [-1, 241, 3.5]) {
      expect(() => armarCierreRevision({ ...base, trayectoNuevoMin })).toThrow(RangeError);
    }
  });

  it('valida minutos editados y tareas ajenas, sin mutar la entrada', () => {
    for (const minutos of [0, 181, 2.5]) {
      expect(() => armarCierreRevision({ ...base, editadas: { 1: minutos } })).toThrow(RangeError);
    }
    expect(() => armarCierreRevision({ ...base, editadas: { 99: 10 } })).toThrow(RangeError);

    const entrada: EntradaCierre = { ...base, editadas: { 2: 28 }, trayectoNuevoMin: 40 };
    const copia = structuredClone(entrada);
    const primera = armarCierreRevision(entrada);
    expect(entrada).toEqual(copia);
    expect(armarCierreRevision(entrada)).toEqual(primera);
  });
});

describe('ajustarMinutosTarde', () => {
  it('acota a 1 y 240', () => {
    expect(ajustarMinutosTarde(5, 5)).toBe(10);
    expect(ajustarMinutosTarde(2, -5)).toBe(1);
    expect(ajustarMinutosTarde(238, 5)).toBe(240);
  });
});
