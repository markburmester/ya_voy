import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import type { BaseDatos } from '@/datos/baseDatos';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos } from '@/datos/tipos';

async function preparar(): Promise<{ db: BaseDatos; repo: Repositorio }> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  return { db, repo: crearRepositorio(db) };
}

async function estimaciones(repo: Repositorio): Promise<number[]> {
  return (await repo.tareas.listar()).map((t) => t.estimacionMin);
}

const INICIALES = [25, 10, 10, 15, 15, 5];

async function seis(repo: Repositorio, minutos: number[]) {
  const tareas = await repo.tareas.listar();
  return tareas.map((t, i) => ({ tareaId: t.id, estimacionMin: minutos[i] }));
}

describe('repositorio.onboarding', () => {
  it('hecho es false en una base recién migrada', async () => {
    const { repo } = await preparar();
    expect(await repo.onboarding.hecho()).toBe(false);
  });

  it('hecho lanza ErrorDatos si falta la fila de ajustes', async () => {
    const { db, repo } = await preparar();
    await db.runAsync('DELETE FROM ajustes');
    await expect(repo.onboarding.hecho()).rejects.toBeInstanceOf(ErrorDatos);
  });

  it('completar guarda las estimaciones, marca hecho y no crea mediciones', async () => {
    const { db, repo } = await preparar();
    const nuevas = [30, 8, 12, 20, 10, 7];
    await repo.onboarding.completar(await seis(repo, nuevas));

    expect(await estimaciones(repo)).toEqual(nuevas);
    expect(await repo.onboarding.hecho()).toBe(true);
    const total = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM mediciones');
    expect(total?.n).toBe(0);
  });

  describe('rechaza sin escribir nada', () => {
    async function comprobar(construir: (base: { tareaId: number; estimacionMin: number }[], propia: number) => { tareaId: number; estimacionMin: number }[]) {
      const { repo } = await preparar();
      const propia = await repo.tareas.crear({ nombre: 'Propia', estimacionMin: 9 });
      const base = await seis(repo, [31, 32, 33, 34, 35, 36]);
      const base6 = base.filter((b) => b.tareaId !== propia.id);
      await expect(repo.onboarding.completar(construir(base6, propia.id))).rejects.toBeInstanceOf(
        ErrorDatos,
      );
      const predefinidas = (await repo.tareas.listar()).filter((t) => t.predefinida);
      expect(predefinidas.map((t) => t.estimacionMin)).toEqual(INICIALES);
      expect(await repo.onboarding.hecho()).toBe(false);
    }

    it('un tareaId inexistente al final', async () => {
      await comprobar((b) => [...b, { tareaId: 9999, estimacionMin: 5 }]);
    });

    it('una tarea no predefinida al final', async () => {
      await comprobar((b, propia) => [...b, { tareaId: propia, estimacionMin: 5 }]);
    });

    it('un tareaId repetido', async () => {
      await comprobar((b) => [...b, { ...b[0] }]);
    });

    it.each([0, -3, 2.5, Number.NaN])('una estimación %p en el último elemento', async (valor) => {
      await comprobar((b) => [...b.slice(0, -1), { ...b[b.length - 1], estimacionMin: valor }]);
    });
  });

  it('una segunda llamada lanza ErrorDatos y respeta lo editado después', async () => {
    const { repo } = await preparar();
    await repo.onboarding.completar(await seis(repo, [30, 8, 12, 20, 10, 7]));
    const primera = (await repo.tareas.listar())[0];
    await repo.tareas.fijarEstimacion(primera.id, 44);

    await expect(repo.onboarding.completar(await seis(repo, [1, 1, 1, 1, 1, 1]))).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    expect(await estimaciones(repo)).toEqual([44, 8, 12, 20, 10, 7]);
  });

  it('ajustes.leer y guardar no incluyen ni alteran la marca', async () => {
    const { repo } = await preparar();
    expect(await repo.ajustes.leer()).toEqual({ margenMin: 10, preavisoMin: 10 });
    await repo.onboarding.completar(await seis(repo, INICIALES));
    expect(await repo.ajustes.guardar({ margenMin: 20 })).toEqual({ margenMin: 20, preavisoMin: 10 });
    expect(await repo.onboarding.hecho()).toBe(true);
  });

  it('guardar ajustes no marca el onboarding como hecho', async () => {
    const { repo } = await preparar();
    await repo.ajustes.guardar({ margenMin: 20, preavisoMin: 5 });
    expect(await repo.onboarding.hecho()).toBe(false);
  });
});
