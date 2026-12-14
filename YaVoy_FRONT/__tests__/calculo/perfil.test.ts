import { MINUTOS_MAX } from '@/calculo/minutosOnboarding';
import { armarFilasPerfil, validarEdicion } from '@/calculo/perfil';
import type { Medicion, Tarea } from '@/datos/tipos';

const HORA = 60 * 60 * 1000;
const T0 = Date.parse('2026-12-01T10:00:00Z');

function tarea(id: number, nombre: string, estimacionMin: number, predefinida = false): Tarea {
  return { id, nombre, orden: id, estimacionMin, predefinida };
}

function medicion(id: number, tareaId: number, minutos: number, medidaEn: number): Medicion {
  return { id, tareaId, minutos, medidaEn };
}

describe('armarFilasPerfil', () => {
  it('sin mediciones la pesimista es la estimación y no hay diferencia', () => {
    const [fila] = armarFilasPerfil([tarea(1, 'Vestirse', 10, true)], new Map());

    expect(fila).toEqual({
      id: 1,
      nombre: 'Vestirse',
      predefinida: true,
      estimacionMin: 10,
      pesimistaMin: 10,
      diferencia: null,
    });
  });

  it('con mediciones la pesimista es la mayor de las 5 más recientes y la diferencia coincide con estimarPesimista', () => {
    const mediciones = new Map([
      [
        1,
        [
          medicion(1, 1, 9, T0),
          medicion(2, 1, 18, T0 + HORA),
          medicion(3, 1, 12, T0 + 2 * HORA),
        ],
      ],
    ]);
    const [fila] = armarFilasPerfil([tarea(1, 'Vestirse', 10)], mediciones);

    expect(fila.pesimistaMin).toBe(18);
    expect(fila.diferencia).toEqual({ tipo: 'mayor', estimada: 10, pesimista: 18 });
  });

  it('con 6 mediciones la más antigua y alta queda fuera de la pesimista', () => {
    const mediciones = new Map([
      [
        1,
        [
          medicion(1, 1, 30, T0 - HORA),
          medicion(2, 1, 4, T0),
          medicion(3, 1, 5, T0 + HORA),
          medicion(4, 1, 6, T0 + 2 * HORA),
          medicion(5, 1, 7, T0 + 3 * HORA),
          medicion(6, 1, 8, T0 + 4 * HORA),
        ],
      ],
    ]);
    const [fila] = armarFilasPerfil([tarea(1, 'Vestirse', 10)], mediciones);

    expect(fila.pesimistaMin).toBe(8);
    expect(fila.diferencia).toEqual({ tipo: 'menor', estimada: 10, pesimista: 8 });
  });

  it('la conversión de milisegundos a ISO no altera el orden de las mediciones', () => {
    const mediciones = new Map([
      [
        1,
        [
          medicion(1, 1, 40, T0 + HORA),
          medicion(2, 1, 5, T0),
        ],
      ],
    ]);
    const [fila] = armarFilasPerfil([tarea(1, 'Vestirse', 10)], mediciones);

    expect(fila.pesimistaMin).toBe(40);
  });

  it('conserva el orden recibido, trata una tarea sin entrada como sin mediciones y no modifica los argumentos', () => {
    const tareas = [tarea(2, 'B', 5), tarea(1, 'A', 7, true)];
    const mediciones = new Map([[2, [medicion(1, 2, 20, T0)]]]);
    const copiaTareas = JSON.parse(JSON.stringify(tareas));
    const copiaMediciones = JSON.parse(JSON.stringify([...mediciones]));

    const filas = armarFilasPerfil(tareas, mediciones);

    expect(filas.map((f) => f.nombre)).toEqual(['B', 'A']);
    expect(filas[0].pesimistaMin).toBe(20);
    expect(filas[1]).toEqual({
      id: 1,
      nombre: 'A',
      predefinida: true,
      estimacionMin: 7,
      pesimistaMin: 7,
      diferencia: null,
    });
    expect(tareas).toEqual(copiaTareas);
    expect([...mediciones]).toEqual(copiaMediciones);
  });

  it('con una lista vacía devuelve []', () => {
    expect(armarFilasPerfil([], new Map())).toEqual([]);
  });
});

describe('validarEdicion', () => {
  it('acepta un nombre y minutos válidos', () => {
    expect(validarEdicion('Ducha', '15')).toEqual({
      ok: true,
      valor: { nombre: 'Ducha', estimacionMin: 15 },
    });
  });

  it('recorta el nombre y los minutos', () => {
    expect(validarEdicion('  Ducha  ', ' 15 ')).toEqual({
      ok: true,
      valor: { nombre: 'Ducha', estimacionMin: 15 },
    });
  });

  it('un nombre vacío o solo con espacios da nombreVacio', () => {
    expect(validarEdicion('', '15')).toEqual({ ok: false, error: 'nombreVacio' });
    expect(validarEdicion('   ', '15')).toEqual({ ok: false, error: 'nombreVacio' });
  });

  it.each(['', '0', '-3', '2.5', '1e2', 'abc'])('los minutos «%s» dan minutosInvalidos', (minutos) => {
    expect(validarEdicion('Ducha', minutos)).toEqual({ ok: false, error: 'minutosInvalidos' });
  });

  it('si nombre y minutos son inválidos a la vez, sale nombreVacio', () => {
    expect(validarEdicion('', '0')).toEqual({ ok: false, error: 'nombreVacio' });
  });

  it.each(['181', '999', String(Number.MAX_SAFE_INTEGER)])(
    'una estimación por encima del tope («%s») da minutosInvalidos',
    (minutos) => {
      expect(validarEdicion('Ducha', minutos)).toEqual({ ok: false, error: 'minutosInvalidos' });
    },
  );

  it('acepta el tope de 180 y el mínimo de 1', () => {
    expect(validarEdicion('Ducha', '180')).toEqual({
      ok: true,
      valor: { nombre: 'Ducha', estimacionMin: 180 },
    });
    expect(validarEdicion('Ducha', '1')).toEqual({
      ok: true,
      valor: { nombre: 'Ducha', estimacionMin: 1 },
    });
  });

  it('el tope lo fija MINUTOS_MAX de minutosOnboarding', () => {
    expect(validarEdicion('Ducha', String(MINUTOS_MAX))).toEqual({
      ok: true,
      valor: { nombre: 'Ducha', estimacionMin: MINUTOS_MAX },
    });
    expect(validarEdicion('Ducha', String(MINUTOS_MAX + 1))).toEqual({
      ok: false,
      error: 'minutosInvalidos',
    });
  });
});
