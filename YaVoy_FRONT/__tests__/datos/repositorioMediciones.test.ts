import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos } from '@/datos/tipos';

async function preparar(): Promise<Repositorio> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  return crearRepositorio(db);
}

describe('repositorio.mediciones', () => {
  it('registrar devuelve la medición guardada', async () => {
    const repo = await preparar();
    const medicion = await repo.mediciones.registrar(1, 22, 5_000);

    expect(medicion).toEqual({ id: 1, tareaId: 1, minutos: 22, medidaEn: 5_000 });
  });

  it('ultimas devuelve las 5 más recientes de 7, de la más nueva a la más antigua', async () => {
    const repo = await preparar();
    for (let i = 1; i <= 7; i++) {
      await repo.mediciones.registrar(1, 10 + i, i * 1_000);
    }
    await repo.mediciones.registrar(2, 99, 50_000);

    const ultimas = await repo.mediciones.ultimas(1, 5);
    expect(ultimas.map((m) => m.medidaEn)).toEqual([7_000, 6_000, 5_000, 4_000, 3_000]);
    expect(ultimas.every((m) => m.tareaId === 1)).toBe(true);
  });

  it('con la misma medida_en desempata por id descendente', async () => {
    const repo = await preparar();
    const a = await repo.mediciones.registrar(1, 10, 1_000);
    const b = await repo.mediciones.registrar(1, 11, 1_000);

    const ultimas = await repo.mediciones.ultimas(1, 5);
    expect(ultimas.map((m) => m.id)).toEqual([b.id, a.id]);
  });

  it('admite mediciones de una tarea archivada', async () => {
    const repo = await preparar();
    const propia = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(propia.id);

    await expect(repo.mediciones.registrar(propia.id, 8, 1)).resolves.toMatchObject({ minutos: 8 });
  });

  it('lanza con tarea inexistente, minutos inválidos o límite inválido', async () => {
    const repo = await preparar();
    await expect(repo.mediciones.registrar(999, 5, 1)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.mediciones.registrar(1, 0, 1)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.mediciones.registrar(1, 2.5, 1)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.mediciones.ultimas(999, 5)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.mediciones.ultimas(1, 0)).rejects.toBeInstanceOf(ErrorDatos);
    expect(await repo.mediciones.ultimas(1, 5)).toEqual([]);
  });
});
