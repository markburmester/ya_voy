import {
  rutaDeAviso,
  seguirRespuestasDeAviso,
  type FuenteRespuestas,
  type RespuestaAviso,
} from '@/avisos/respuestaAviso';

describe('rutaDeAviso', () => {
  it('lleva a la revisión solo con tipo revision', () => {
    expect(rutaDeAviso({ tipo: 'revision', planId: 3 })).toBe('/revision');
    expect(rutaDeAviso({ tipo: 'inicio', planId: 3 })).toBeNull();
    for (const valor of [undefined, null, 'revision', 5, {}]) {
      expect(rutaDeAviso(valor)).toBeNull();
    }
  });
});

function fuente(opciones: { ultima?: RespuestaAviso | null; ultimaLanza?: boolean; escucharLanza?: boolean } = {}) {
  let oyente: ((r: RespuestaAviso) => void) | null = null;
  let resolverUltima: (r: RespuestaAviso | null) => void = () => {};
  const baja = jest.fn();
  const f: FuenteRespuestas = {
    escuchar(alRecibir) {
      if (opciones.escucharLanza) {
        throw new Error('sin escuchar');
      }
      oyente = alRecibir;
      return baja;
    },
    ultima() {
      if (opciones.ultimaLanza) {
        throw new Error('sin ultima');
      }
      return new Promise((resolver) => {
        resolverUltima = resolver;
      });
    },
  };
  return { f, baja, emitir: (r: RespuestaAviso) => oyente?.(r), resolverUltima: (r: RespuestaAviso | null) => resolverUltima(r) };
}

const revision: RespuestaAviso = { id: 'a', datos: { tipo: 'revision', planId: 1 } };

describe('seguirRespuestasDeAviso', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('navega con una respuesta revision y no con otro tipo', () => {
    const { f, emitir } = fuente();
    const navegar = jest.fn();
    seguirRespuestasDeAviso(f, navegar);
    emitir({ id: 'b', datos: { tipo: 'inicio', planId: 1 } });
    expect(navegar).not.toHaveBeenCalled();
    emitir(revision);
    expect(navegar).toHaveBeenCalledWith('/revision');
  });

  it('navega una sola vez por id entre listener y ultima', async () => {
    const { f, emitir, resolverUltima } = fuente();
    const navegar = jest.fn();
    seguirRespuestasDeAviso(f, navegar);
    emitir(revision);
    resolverUltima(revision);
    await Promise.resolve();
    await Promise.resolve();
    expect(navegar).toHaveBeenCalledTimes(1);
  });

  it('navega con la ultima si no hubo listener', async () => {
    const { f, resolverUltima } = fuente();
    const navegar = jest.fn();
    seguirRespuestasDeAviso(f, navegar);
    resolverUltima(revision);
    await Promise.resolve();
    await Promise.resolve();
    expect(navegar).toHaveBeenCalledWith('/revision');
  });

  it('no propaga errores de la fuente', () => {
    const navegar = jest.fn();
    expect(() => seguirRespuestasDeAviso(fuente({ escucharLanza: true }).f, navegar)).not.toThrow();
    expect(() => seguirRespuestasDeAviso(fuente({ ultimaLanza: true }).f, navegar)).not.toThrow();
  });

  it('la baja cancela la suscripción y descarta una ultima posterior', async () => {
    const { f, baja, emitir, resolverUltima } = fuente();
    const navegar = jest.fn();
    const darDeBaja = seguirRespuestasDeAviso(f, navegar);
    darDeBaja();
    expect(baja).toHaveBeenCalledTimes(1);
    resolverUltima(revision);
    emitir(revision);
    await Promise.resolve();
    await Promise.resolve();
    expect(navegar).not.toHaveBeenCalled();
  });
});
