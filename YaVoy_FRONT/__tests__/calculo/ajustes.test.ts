import {
  ajustarMinutos,
  COLCHON_POR_DEFECTO_MIN,
  RANGOS,
  validarAjustes,
  validarDestino,
  validarMinutos,
} from '@/calculo/ajustes';

const RANGO = { minimo: 0, maximo: 60 };

describe('validarMinutos', () => {
  it('acepta un entero dentro del rango', () => {
    expect(validarMinutos('10', RANGO)).toEqual({ ok: true, valor: 10 });
  });

  it('recorta espacios y acepta ceros a la izquierda', () => {
    expect(validarMinutos(' 7 ', RANGO)).toEqual({ ok: true, valor: 7 });
    expect(validarMinutos('007', RANGO)).toEqual({ ok: true, valor: 7 });
  });

  it('vacío o solo espacios da vacio', () => {
    expect(validarMinutos('', RANGO)).toEqual({ ok: false, error: 'vacio' });
    expect(validarMinutos('   ', RANGO)).toEqual({ ok: false, error: 'vacio' });
  });

  it('decimales, letras, notación científica, signo + y espacios internos dan noEntero', () => {
    for (const texto of ['2.5', 'abc', '1e2', '+5', '1 0']) {
      expect(validarMinutos(texto, RANGO)).toEqual({ ok: false, error: 'noEntero' });
    }
  });

  it('negativos y superiores al máximo dan fueraDeRango', () => {
    expect(validarMinutos('-1', RANGO)).toEqual({ ok: false, error: 'fueraDeRango' });
    expect(validarMinutos('61', RANGO)).toEqual({ ok: false, error: 'fueraDeRango' });
  });

  it('los extremos del rango son válidos', () => {
    expect(validarMinutos('0', RANGO)).toEqual({ ok: true, valor: 0 });
    expect(validarMinutos('60', RANGO)).toEqual({ ok: true, valor: 60 });
  });
});

describe('ajustarMinutos', () => {
  it('suma y resta de uno en uno', () => {
    expect(ajustarMinutos('10', 1, RANGO)).toBe('11');
    expect(ajustarMinutos('10', -1, RANGO)).toBe('9');
  });

  it('se detiene en el mínimo y en el máximo', () => {
    expect(ajustarMinutos('0', -1, RANGO)).toBe('0');
    expect(ajustarMinutos('60', 1, RANGO)).toBe('60');
  });

  it('lleva un valor fuera de rango al extremo más cercano', () => {
    expect(ajustarMinutos('90', 1, RANGO)).toBe('60');
    expect(ajustarMinutos('-5', -1, RANGO)).toBe('0');
  });

  it('un texto vacío o no entero devuelve el mínimo', () => {
    expect(ajustarMinutos('', 1, RANGO)).toBe(String(RANGO.minimo));
    expect(ajustarMinutos('abc', -1, RANGO)).toBe(String(RANGO.minimo));
  });
});

describe('validarAjustes', () => {
  it('devuelve los números si ambos son válidos', () => {
    expect(validarAjustes({ margen: '10', preaviso: '10' })).toEqual({
      ok: true,
      ajustes: { margenMin: 10, preavisoMin: 10 },
    });
  });

  it('devuelve todos los errores a la vez', () => {
    expect(validarAjustes({ margen: '61', preaviso: '' })).toEqual({
      ok: false,
      errores: { margenMin: 'fueraDeRango', preavisoMin: 'vacio' },
    });
  });

  it('el preaviso admite 120 y rechaza 121', () => {
    expect(validarAjustes({ margen: '10', preaviso: '120' })).toMatchObject({ ok: true });
    expect(validarAjustes({ margen: '10', preaviso: '121' })).toEqual({
      ok: false,
      errores: { preavisoMin: 'fueraDeRango' },
    });
  });

  it('margen 0 y preaviso 0 son válidos', () => {
    expect(validarAjustes({ margen: '0', preaviso: '0' })).toEqual({
      ok: true,
      ajustes: { margenMin: 0, preavisoMin: 0 },
    });
  });
});

describe('validarDestino', () => {
  it('devuelve el nombre recortado y los números', () => {
    expect(validarDestino({ nombre: '  Álamo ', trayecto: '20', colchon: '5' })).toEqual({
      ok: true,
      destino: { nombre: 'Álamo', trayectoMin: 20, colchonMin: 5 },
    });
  });

  it('un nombre solo con espacios da vacio', () => {
    expect(validarDestino({ nombre: '  ', trayecto: '20', colchon: '5' })).toEqual({
      ok: false,
      errores: { nombre: 'vacio' },
    });
  });

  it('el trayecto es obligatorio', () => {
    expect(validarDestino({ nombre: 'Casa', trayecto: '', colchon: '5' })).toEqual({
      ok: false,
      errores: { trayectoMin: 'vacio' },
    });
  });

  it('el trayecto admite 0 y 240 y rechaza 241', () => {
    expect(validarDestino({ nombre: 'Casa', trayecto: '0', colchon: '5' })).toMatchObject({ ok: true });
    expect(validarDestino({ nombre: 'Casa', trayecto: '240', colchon: '5' })).toMatchObject({ ok: true });
    expect(validarDestino({ nombre: 'Casa', trayecto: '241', colchon: '5' })).toEqual({
      ok: false,
      errores: { trayectoMin: 'fueraDeRango' },
    });
  });

  it('el colchón rechaza 61', () => {
    expect(validarDestino({ nombre: 'Casa', trayecto: '20', colchon: '61' })).toEqual({
      ok: false,
      errores: { colchonMin: 'fueraDeRango' },
    });
  });

  it('devuelve todos los errores a la vez', () => {
    expect(validarDestino({ nombre: '', trayecto: '', colchon: '61' })).toEqual({
      ok: false,
      errores: { nombre: 'vacio', trayectoMin: 'vacio', colchonMin: 'fueraDeRango' },
    });
  });
});

describe('RANGOS y COLCHON_POR_DEFECTO_MIN', () => {
  it('tienen los límites de producto', () => {
    expect(RANGOS).toEqual({
      margenMin: { minimo: 0, maximo: 60 },
      preavisoMin: { minimo: 0, maximo: 120 },
      trayectoMin: { minimo: 0, maximo: 240 },
      colchonMin: { minimo: 0, maximo: 60 },
    });
    expect(COLCHON_POR_DEFECTO_MIN).toBe(5);
  });
});
