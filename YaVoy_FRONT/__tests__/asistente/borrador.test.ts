import { aDatosPlan, BORRADOR_VACIO, reducirBorrador, type Borrador } from '@/asistente/borrador';
import type { Plan } from '@/datos/tipos';

const completo: Borrador = {
  planId: null,
  nombre: 'Cena',
  horaPlan: 1000,
  destinoId: 3,
  tareas: [
    { tareaId: 1, duracionMin: 20 },
    { tareaId: 2, duracionMin: 10 },
  ],
};

describe('reducirBorrador', () => {
  it('el borrador vacío no tiene nada', () => {
    expect(BORRADOR_VACIO).toEqual({
      planId: null,
      nombre: null,
      horaPlan: null,
      destinoId: null,
      tareas: [],
    });
  });

  it('fijarHoraYNombre cambia solo hora y nombre', () => {
    const antes = { ...completo };
    const despues = reducirBorrador(completo, {
      tipo: 'fijarHoraYNombre',
      horaPlan: 2000,
      nombre: null,
    });
    expect(despues).toEqual({ ...completo, horaPlan: 2000, nombre: null });
    expect(completo).toEqual(antes);
    expect(despues).not.toBe(completo);
  });

  it('fijarDestino cambia solo el destino', () => {
    const despues = reducirBorrador(completo, { tipo: 'fijarDestino', destinoId: 9 });
    expect(despues).toEqual({ ...completo, destinoId: 9 });
    expect(completo.destinoId).toBe(3);
  });

  it('fijarTareas cambia solo las tareas', () => {
    const tareas = [{ tareaId: 5, duracionMin: 7 }];
    const despues = reducirBorrador(completo, { tipo: 'fijarTareas', tareas });
    expect(despues).toEqual({ ...completo, tareas });
    expect(completo.tareas).toHaveLength(2);
  });

  it('reiniciar devuelve el borrador vacío', () => {
    expect(reducirBorrador({ ...completo, planId: 4 }, { tipo: 'reiniciar' })).toBe(BORRADOR_VACIO);
    expect(BORRADOR_VACIO.planId).toBeNull();
  });

  it('cargarPlan fija planId, nombre, hora, destino y solo tareaId y duracionMin', () => {
    const plan: Plan = {
      id: 7,
      nombre: 'Dentista',
      horaPlan: 5000,
      destinoId: 2,
      estado: 'activo',
      minutosTarde: null,
      creadoEn: 1,
      tareas: [
        { tareaId: 4, nombre: 'Ducha', duracionMin: 15 },
        { tareaId: 1, nombre: 'Vestirse', duracionMin: 8 },
      ],
    };
    expect(reducirBorrador(BORRADOR_VACIO, { tipo: 'cargarPlan', plan })).toEqual({
      planId: 7,
      nombre: 'Dentista',
      horaPlan: 5000,
      destinoId: 2,
      tareas: [
        { tareaId: 4, duracionMin: 15 },
        { tareaId: 1, duracionMin: 8 },
      ],
    });
  });

  it('las demás acciones conservan planId', () => {
    const editando = { ...completo, planId: 9 };
    expect(reducirBorrador(editando, { tipo: 'fijarHoraYNombre', horaPlan: 1, nombre: null }).planId).toBe(9);
    expect(reducirBorrador(editando, { tipo: 'fijarDestino', destinoId: 1 }).planId).toBe(9);
    expect(reducirBorrador(editando, { tipo: 'fijarTareas', tareas: [] }).planId).toBe(9);
  });
});

describe('aDatosPlan', () => {
  it('devuelve null sin hora, sin destino o sin tareas', () => {
    expect(aDatosPlan(BORRADOR_VACIO)).toBeNull();
    expect(aDatosPlan({ ...completo, horaPlan: null })).toBeNull();
    expect(aDatosPlan({ ...completo, destinoId: null })).toBeNull();
    expect(aDatosPlan({ ...completo, tareas: [] })).toBeNull();
  });

  it('devuelve el DatosPlan exacto cuando está completo', () => {
    expect(aDatosPlan(completo)).toEqual({
      nombre: 'Cena',
      horaPlan: 1000,
      destinoId: 3,
      tareas: [
        { tareaId: 1, duracionMin: 20 },
        { tareaId: 2, duracionMin: 10 },
      ],
    });
  });

  it('conserva un nombre null', () => {
    expect(aDatosPlan({ ...completo, nombre: null })?.nombre).toBeNull();
  });
});

describe('aDatosPlan con planId', () => {
  it('no incluye planId', () => {
    expect(Object.keys(aDatosPlan({ ...completo, planId: 3 }) ?? {}).sort()).toEqual([
      'destinoId',
      'horaPlan',
      'nombre',
      'tareas',
    ]);
  });
});
