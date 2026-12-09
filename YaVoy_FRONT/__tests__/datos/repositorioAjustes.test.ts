import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos } from '@/datos/tipos';

async function preparar(): Promise<Repositorio> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  return crearRepositorio(db);
}

describe('repositorio.ajustes', () => {
  it('leer devuelve los valores por defecto', async () => {
    const repo = await preparar();
    expect(await repo.ajustes.leer()).toEqual({ margenMin: 10, preavisoMin: 10 });
  });

  it('guardar parcial cambia una clave y conserva la otra', async () => {
    const repo = await preparar();
    const resultado = await repo.ajustes.guardar({ margenMin: 20 });

    expect(resultado).toEqual({ margenMin: 20, preavisoMin: 10 });
    expect(await repo.ajustes.leer()).toEqual(resultado);
  });

  it('guardar acepta 0 y un objeto vacío no cambia nada', async () => {
    const repo = await preparar();
    expect(await repo.ajustes.guardar({ preavisoMin: 0 })).toEqual({ margenMin: 10, preavisoMin: 0 });
    expect(await repo.ajustes.guardar({})).toEqual({ margenMin: 10, preavisoMin: 0 });
  });

  it('guardar rechaza negativos y no enteros sin escribir nada', async () => {
    const repo = await preparar();
    await expect(repo.ajustes.guardar({ margenMin: -1 })).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.ajustes.guardar({ preavisoMin: 2.5 })).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.ajustes.guardar({ margenMin: 30, preavisoMin: -5 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    expect(await repo.ajustes.leer()).toEqual({ margenMin: 10, preavisoMin: 10 });
  });
});
