import {
  ajustarHoraDelDia,
  horaInicial,
  LONGITUD_MAX_NOMBRE,
  validarPasoHora,
} from '@/calculo/pasoHora';

function a(horas: number, minutos: number, segundos = 0, ms = 0): number {
  return new Date(2026, 11, 9, horas, minutos, segundos, ms).getTime();
}

describe('horaInicial', () => {
  it('devuelve el primer múltiplo de 5 minutos estrictamente posterior', () => {
    expect(horaInicial(a(14, 7))).toEqual({ horas: 14, minutos: 10 });
    expect(horaInicial(a(14, 10))).toEqual({ horas: 14, minutos: 15 });
    expect(horaInicial(a(14, 10, 30))).toEqual({ horas: 14, minutos: 15 });
    expect(horaInicial(a(0, 0))).toEqual({ horas: 0, minutos: 5 });
    expect(horaInicial(a(23, 54))).toEqual({ horas: 23, minutos: 55 });
  });

  it('devuelve null cuando hoy ya no quedan horas', () => {
    expect(horaInicial(a(23, 55))).toBeNull();
    expect(horaInicial(a(23, 59, 59))).toBeNull();
  });
});

describe('validarPasoHora: hora', () => {
  it('acepta una hora futura y devuelve el ms del día local', () => {
    expect(validarPasoHora({ horas: 18, minutos: 30, nombre: '' }, a(14, 10))).toEqual({
      ok: true,
      horaPlan: a(18, 30),
      nombre: null,
    });
  });

  it('rechaza una hora pasada', () => {
    expect(validarPasoHora({ horas: 9, minutos: 0, nombre: '' }, a(14, 10))).toEqual({
      ok: false,
      errorHora: 'pasada',
    });
  });

  it('rechaza la hora igual a ahora', () => {
    expect(validarPasoHora({ horas: 14, minutos: 10, nombre: '' }, a(14, 10))).toEqual({
      ok: false,
      errorHora: 'pasada',
    });
  });

  it('rechaza la hora del minuto en curso cuando ahora va a mitad de minuto', () => {
    expect(validarPasoHora({ horas: 14, minutos: 10, nombre: '' }, a(14, 10, 30))).toEqual({
      ok: false,
      errorHora: 'pasada',
    });
  });

  it('acepta una hora un segundo posterior a ahora', () => {
    const resultado = validarPasoHora({ horas: 14, minutos: 10, nombre: '' }, a(14, 9, 59));
    expect(resultado).toEqual({ ok: true, horaPlan: a(14, 10), nombre: null });
  });
});

describe('validarPasoHora: nombre', () => {
  const ahora = a(10, 0);
  const base = { horas: 18, minutos: 0 };

  it('recorta el nombre', () => {
    expect(validarPasoHora({ ...base, nombre: '  Cena con Laura  ' }, ahora)).toMatchObject({
      ok: true,
      nombre: 'Cena con Laura',
    });
  });

  it('convierte un nombre vacío o de espacios en null', () => {
    expect(validarPasoHora({ ...base, nombre: '' }, ahora)).toMatchObject({ ok: true, nombre: null });
    expect(validarPasoHora({ ...base, nombre: '   ' }, ahora)).toMatchObject({ ok: true, nombre: null });
  });

  it('acepta 40 caracteres y rechaza 41 tras el recorte', () => {
    const justo = 'a'.repeat(LONGITUD_MAX_NOMBRE);
    expect(validarPasoHora({ ...base, nombre: justo }, ahora)).toMatchObject({ ok: true, nombre: justo });
    expect(validarPasoHora({ ...base, nombre: justo + 'a' }, ahora)).toEqual({
      ok: false,
      errorNombre: 'largo',
    });
  });

  it('no cuenta los espacios alrededor', () => {
    const justo = 'a'.repeat(LONGITUD_MAX_NOMBRE);
    const resultado = validarPasoHora({ ...base, nombre: `     ${justo}     ` }, ahora);
    expect(resultado).toMatchObject({ ok: true, nombre: justo });
  });

  it('devuelve los dos errores a la vez', () => {
    expect(
      validarPasoHora({ horas: 9, minutos: 0, nombre: 'a'.repeat(41) }, ahora),
    ).toEqual({ ok: false, errorHora: 'pasada', errorNombre: 'largo' });
  });
});

describe('validarPasoHora: rangos', () => {
  const ahora = a(10, 0);

  it.each([
    [24, 0],
    [-1, 0],
    [10, 60],
    [10, -1],
    [10.5, 0],
    [10, 0.5],
    [Number.NaN, 0],
  ])('lanza RangeError con horas %p y minutos %p', (horas, minutos) => {
    expect(() => validarPasoHora({ horas, minutos, nombre: '' }, ahora)).toThrow(RangeError);
  });

  it('acepta minutos que no son múltiplo de 5', () => {
    expect(validarPasoHora({ horas: 18, minutos: 7, nombre: '' }, ahora)).toMatchObject({
      ok: true,
      horaPlan: a(18, 7),
    });
  });
});

describe('ajustarHoraDelDia', () => {
  it('sube y baja las horas de 1 en 1 con vuelta 23↔0', () => {
    expect(ajustarHoraDelDia({ horas: 10, minutos: 30 }, 'horas', 1)).toEqual({ horas: 11, minutos: 30 });
    expect(ajustarHoraDelDia({ horas: 23, minutos: 30 }, 'horas', 1)).toEqual({ horas: 0, minutos: 30 });
    expect(ajustarHoraDelDia({ horas: 0, minutos: 30 }, 'horas', -1)).toEqual({ horas: 23, minutos: 30 });
  });

  it('sube y baja los minutos de 5 en 5 con vuelta 55↔0 sin cambiar la hora', () => {
    expect(ajustarHoraDelDia({ horas: 10, minutos: 50 }, 'minutos', 1)).toEqual({ horas: 10, minutos: 55 });
    expect(ajustarHoraDelDia({ horas: 10, minutos: 55 }, 'minutos', 1)).toEqual({ horas: 10, minutos: 0 });
    expect(ajustarHoraDelDia({ horas: 10, minutos: 0 }, 'minutos', -1)).toEqual({ horas: 10, minutos: 55 });
  });
});
