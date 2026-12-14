import { Platform } from 'react-native';

import { abrirConReintento } from '@/datos/abrirBase';

const ERROR_HANDLE = new Error(
  'Access Handles cannot be created if there is another open Access Handle or Writable stream associated with the same file.',
);

function fallos(n: number, despues: string) {
  let llamadas = 0;
  const abrir = jest.fn(async () => {
    llamadas++;
    if (llamadas <= n) throw ERROR_HANDLE;
    return despues;
  });
  return abrir;
}

const esperarFalso = jest.fn(async () => undefined);

beforeEach(() => {
  esperarFalso.mockClear();
});

describe('abrirConReintento', () => {
  it('en web reintenta mientras el handle esté ocupado y devuelve la base al tener éxito', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const abrir = fallos(2, 'base');

    await expect(abrirConReintento(abrir, { esperar: esperarFalso })).resolves.toBe('base');
    expect(abrir).toHaveBeenCalledTimes(3);
    expect(esperarFalso).toHaveBeenCalledTimes(2);
    expect(esperarFalso).toHaveBeenCalledWith(500);
  });

  it('en web relanza el último error tras agotar los intentos', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const abrir = jest.fn(async () => {
      throw ERROR_HANDLE;
    });

    await expect(
      abrirConReintento(abrir, { intentos: 3, esperaMs: 10, esperar: esperarFalso }),
    ).rejects.toBe(ERROR_HANDLE);
    expect(abrir).toHaveBeenCalledTimes(3);
    expect(esperarFalso).toHaveBeenCalledTimes(2);
  });

  it('relanza al primer intento un error que no es de handle ocupado', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const otro = new Error('disco lleno');
    const abrir = jest.fn(async () => {
      throw otro;
    });

    await expect(abrirConReintento(abrir, { esperar: esperarFalso })).rejects.toBe(otro);
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(esperarFalso).not.toHaveBeenCalled();
  });

  it('fuera de web no reintenta aunque el mensaje sea de handle ocupado', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const abrir = jest.fn(async () => {
      throw ERROR_HANDLE;
    });

    await expect(abrirConReintento(abrir, { esperar: esperarFalso })).rejects.toBe(ERROR_HANDLE);
    expect(abrir).toHaveBeenCalledTimes(1);
    expect(esperarFalso).not.toHaveBeenCalled();
  });
});
