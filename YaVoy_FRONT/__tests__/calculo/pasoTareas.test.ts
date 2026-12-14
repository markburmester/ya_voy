import { aDatosPlan, type Borrador } from '@/asistente/borrador';
import { armarFilasPerfil, type FilaPerfil } from '@/calculo/perfil';
import {
  aTareasDelBorrador,
  marcarTarea,
  moverTarea,
  quitarTarea,
  restaurarElegidas,
  sumarMinutos,
} from '@/calculo/pasoTareas';
import type { Medicion, Tarea } from '@/datos/tipos';

const ORDEN = [1, 2, 3, 4];

function fila(id: number, pesimistaMin: number): FilaPerfil {
  return {
    id,
    nombre: `Tarea ${id}`,
    predefinida: true,
    estimacionMin: pesimistaMin,
    pesimistaMin,
    diferencia: null,
  };
}

describe('marcarTarea', () => {
  it('inserta según el orden por defecto entre las ya elegidas', () => {
    expect(marcarTarea([], 3, ORDEN)).toEqual([3]);
    expect(marcarTarea([3], 1, ORDEN)).toEqual([1, 3]);
    expect(marcarTarea([1, 3], 2, ORDEN)).toEqual([1, 2, 3]);
    expect(marcarTarea([1, 3], 4, ORDEN)).toEqual([1, 3, 4]);
  });

  it('respeta un orden reordenado de las tareas por defecto', () => {
    // El orden por defecto incluye 2 y 4; [3,1] son las elegidas en su orden de plan.
    const reordenado = [3, 2, 1, 4];
    expect(marcarTarea([3, 1], 2, reordenado)).toEqual([3, 2, 1]);
    expect(marcarTarea([3, 1], 4, reordenado)).toEqual([3, 1, 4]);
  });

  it('devuelve una copia sin cambios si ya está elegida o no está en el orden por defecto', () => {
    const elegidas = [1, 3];
    const ya = marcarTarea(elegidas, 3, ORDEN);
    const ausente = marcarTarea(elegidas, 9, ORDEN);
    expect(ya).toEqual([1, 3]);
    expect(ausente).toEqual([1, 3]);
    expect(ya).not.toBe(elegidas);
    expect(ausente).not.toBe(elegidas);
    expect(elegidas).toEqual([1, 3]);
  });
});

describe('quitarTarea', () => {
  it('quita la tarea y conserva el orden de las demás', () => {
    expect(quitarTarea([1, 2, 3], 2)).toEqual([1, 3]);
  });

  it('quitar una tarea que no está devuelve una copia igual', () => {
    const elegidas = [1, 2, 3];
    const resultado = quitarTarea(elegidas, 9);
    expect(resultado).toEqual([1, 2, 3]);
    expect(resultado).not.toBe(elegidas);
  });
});

describe('moverTarea', () => {
  it('intercambia la tarea con su vecina en el sentido indicado', () => {
    expect(moverTarea([1, 2, 3], 2, 'arriba')).toEqual([2, 1, 3]);
    expect(moverTarea([1, 2, 3], 2, 'abajo')).toEqual([1, 3, 2]);
  });

  it('no cambia nada en los extremos ni con un id ausente, y no muta el argumento', () => {
    const elegidas = [1, 2, 3];
    expect(moverTarea(elegidas, 1, 'arriba')).toEqual([1, 2, 3]);
    expect(moverTarea(elegidas, 3, 'abajo')).toEqual([1, 2, 3]);
    expect(moverTarea(elegidas, 9, 'arriba')).toEqual([1, 2, 3]);
    expect(elegidas).toEqual([1, 2, 3]);
    expect(moverTarea(elegidas, 2, 'arriba')).not.toBe(elegidas);
  });
});

describe('restaurarElegidas', () => {
  const ordenBase = [1, 2, 3];

  it('conserva el orden guardado', () => {
    expect(restaurarElegidas([{ tareaId: 3, duracionMin: 5 }, { tareaId: 1, duracionMin: 5 }], ordenBase)).toEqual([3, 1]);
  });

  it('descarta las tareas archivadas (ya no están en el orden por defecto)', () => {
    expect(restaurarElegidas([{ tareaId: 9, duracionMin: 5 }, { tareaId: 2, duracionMin: 5 }], ordenBase)).toEqual([2]);
  });

  it('deja una sola vez un id repetido y devuelve [] sin tareas guardadas', () => {
    expect(
      restaurarElegidas(
        [
          { tareaId: 2, duracionMin: 5 },
          { tareaId: 2, duracionMin: 7 },
        ],
        ordenBase,
      ),
    ).toEqual([2]);
    expect(restaurarElegidas([], ordenBase)).toEqual([]);
  });
});

describe('sumarMinutos y aTareasDelBorrador con la pesimista', () => {
  const tareas: Tarea[] = [
    { id: 1, nombre: 'Vestirse', orden: 1, estimacionMin: 10, predefinida: true },
    { id: 2, nombre: 'Lectura', orden: 2, estimacionMin: 10, predefinida: false },
    { id: 3, nombre: 'Bolso', orden: 3, estimacionMin: 5, predefinida: true },
  ];
  const mediciones: Medicion[] = [
    { id: 1, tareaId: 1, minutos: 8, medidaEn: 1000 },
    { id: 2, tareaId: 1, minutos: 18, medidaEn: 2000 },
  ];
  const filas = armarFilasPerfil(tareas, new Map([[1, mediciones]]));

  it('la pesimista sale de las mediciones (estimación 10, mediciones 8 y 18 → 18)', () => {
    expect(filas.find((f) => f.id === 1)?.pesimistaMin).toBe(18);
    expect(filas.find((f) => f.id === 2)?.pesimistaMin).toBe(10);
  });

  it('sumarMinutos suma solo las elegidas y da 0 sin elegidas', () => {
    expect(sumarMinutos([1, 3], filas)).toBe(18 + 5);
    expect(sumarMinutos([2], filas)).toBe(10);
    expect(sumarMinutos([], filas)).toBe(0);
  });

  it('aTareasDelBorrador usa la pesimista, sigue el orden de las elegidas y omite ids sin fila', () => {
    expect(aTareasDelBorrador([3, 1, 9], filas)).toEqual([
      { tareaId: 3, duracionMin: 5 },
      { tareaId: 1, duracionMin: 18 },
    ]);
  });
});

describe('aDatosPlan con el resultado del paso de tareas', () => {
  const base: Omit<Borrador, 'tareas'> = { planId: null, nombre: 'Cena', horaPlan: 1000, destinoId: 3 };

  it('devuelve el DatosPlan exacto con la hora y el destino fijados', () => {
    const filas = [fila(1, 20), fila(2, 10)];
    const tareas = aTareasDelBorrador([2, 1], filas);
    expect(aDatosPlan({ ...base, tareas })).toEqual({
      nombre: 'Cena',
      horaPlan: 1000,
      destinoId: 3,
      tareas: [
        { tareaId: 2, duracionMin: 10 },
        { tareaId: 1, duracionMin: 20 },
      ],
    });
  });

  it('sin elegidas devuelve null', () => {
    const tareas = aTareasDelBorrador([], [fila(1, 20)]);
    expect(aDatosPlan({ ...base, tareas })).toBeNull();
  });
});
