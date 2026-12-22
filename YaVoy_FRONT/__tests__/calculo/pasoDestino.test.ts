import { buscarDestinoEnCasa, DESTINO_EN_CASA, esDestinoEnCasa, quitarDestinoEnCasa } from '@/calculo/pasoDestino';
import type { Destino } from '@/datos/tipos';

function destino(id: number, nombre: string, trayectoMin: number, colchonMin: number): Destino {
  return { id, nombre, trayectoMin, colchonMin };
}

describe('esDestinoEnCasa', () => {
  it('reconoce «En casa» con trayecto 0 y colchón 0, sin mirar mayúsculas ni espacios', () => {
    expect(esDestinoEnCasa({ nombre: ' en CASA ', trayectoMin: 0, colchonMin: 0 })).toBe(true);
  });

  it('no lo reconoce con otro nombre o con minutos', () => {
    expect(esDestinoEnCasa({ nombre: 'Peruano', trayectoMin: 0, colchonMin: 0 })).toBe(false);
    expect(esDestinoEnCasa({ nombre: 'En casa', trayectoMin: 5, colchonMin: 0 })).toBe(false);
  });
});

describe('buscarDestinoEnCasa', () => {
  it('devuelve null con la lista vacía', () => {
    expect(buscarDestinoEnCasa([])).toBeNull();
  });

  it('encuentra «En casa» con trayecto 0 y colchón 0', () => {
    const casa = destino(1, DESTINO_EN_CASA.nombre, 0, 0);
    expect(buscarDestinoEnCasa([destino(2, 'Gimnasio', 15, 5), casa])).toBe(casa);
  });

  it('ignora mayúsculas, minúsculas y espacios alrededor del nombre', () => {
    const casa = destino(1, '  EN CASA ', 0, 0);
    expect(buscarDestinoEnCasa([casa])).toBe(casa);
  });

  it('no cuenta «En casa» con trayecto distinto de 0', () => {
    expect(buscarDestinoEnCasa([destino(1, 'En casa', 10, 0)])).toBeNull();
  });

  it('no cuenta «En casa» con colchón distinto de 0', () => {
    expect(buscarDestinoEnCasa([destino(1, 'En casa', 0, 5)])).toBeNull();
  });

  it('no cuenta otro nombre aunque tenga 0 y 0', () => {
    expect(buscarDestinoEnCasa([destino(1, 'Casa', 0, 0)])).toBeNull();
  });

  it('devuelve el primero de la lista si hay dos candidatos válidos', () => {
    const primero = destino(3, 'En casa', 0, 0);
    const segundo = destino(4, 'en casa', 0, 0);
    expect(buscarDestinoEnCasa([primero, segundo])).toBe(primero);
  });
});

describe('quitarDestinoEnCasa', () => {
  it('quita «En casa» con 0 y 0 y conserva el orden del resto', () => {
    const casa = destino(1, 'En casa', 0, 0);
    const gimnasio = destino(2, 'Gimnasio', 15, 5);
    const oficina = destino(3, 'Oficina', 30, 5);
    expect(quitarDestinoEnCasa([gimnasio, casa, oficina])).toEqual([gimnasio, oficina]);
  });

  it('devuelve una lista vacía con la lista vacía', () => {
    expect(quitarDestinoEnCasa([])).toEqual([]);
  });

  it('conserva «En casa» con trayecto o colchón distintos de 0', () => {
    const conTrayecto = destino(1, 'En casa', 10, 0);
    const conColchon = destino(2, 'En casa', 0, 5);
    expect(quitarDestinoEnCasa([conTrayecto, conColchon])).toEqual([conTrayecto, conColchon]);
  });

  it('con dos «En casa» de 0 y 0 solo quita el que devuelve buscarDestinoEnCasa', () => {
    const primero = destino(3, 'En casa', 0, 0);
    const segundo = destino(4, 'en casa', 0, 0);
    expect(quitarDestinoEnCasa([primero, segundo])).toEqual([segundo]);
  });
});
