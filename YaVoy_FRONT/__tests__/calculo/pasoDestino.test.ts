import { buscarDestinoEnCasa, DESTINO_EN_CASA } from '@/calculo/pasoDestino';
import type { Destino } from '@/datos/tipos';

function destino(id: number, nombre: string, trayectoMin: number, colchonMin: number): Destino {
  return { id, nombre, trayectoMin, colchonMin };
}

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
