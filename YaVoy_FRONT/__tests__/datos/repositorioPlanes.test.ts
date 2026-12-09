import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import type { BaseDatos } from '@/datos/baseDatos';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos, type DatosPlan } from '@/datos/tipos';

type Entorno = { db: BaseDatos; repo: Repositorio; destinoId: number };

async function preparar(): Promise<Entorno> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  const repo = crearRepositorio(db);
  const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
  return { db, repo, destinoId: destino.id };
}

function datos(destinoId: number, ids: number[] = [1, 2, 3], extra: Partial<DatosPlan> = {}): DatosPlan {
  return {
    nombre: 'Cena',
    horaPlan: 10_000,
    destinoId,
    tareas: ids.map((tareaId, i) => ({ tareaId, duracionMin: 10 + i })),
    ...extra,
  };
}

async function contar(db: BaseDatos, tabla: 'planes' | 'plan_tareas'): Promise<number> {
  const fila = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabla}`);
  return fila?.n ?? -1;
}

describe('repositorio.planes', () => {
  it('crea un plan activo con sus tareas en el orden recibido', async () => {
    const { repo, destinoId } = await preparar();
    const plan = await repo.planes.crear(datos(destinoId, [3, 1, 2]), 777);

    expect(plan).toEqual({
      id: 1,
      nombre: 'Cena',
      horaPlan: 10_000,
      destinoId,
      estado: 'activo',
      minutosTarde: null,
      creadoEn: 777,
      tareas: [
        { tareaId: 3, nombre: 'Vestirse', duracionMin: 10 },
        { tareaId: 1, nombre: 'Ducha con pelo', duracionMin: 11 },
        { tareaId: 2, nombre: 'Ducha rápida', duracionMin: 12 },
      ],
    });
    expect(await repo.planes.obtenerActivo()).toEqual(plan);
  });

  it('obtenerActivo devuelve null sin plan activo y el nombre del plan puede ser null', async () => {
    const { repo, destinoId } = await preparar();
    expect(await repo.planes.obtenerActivo()).toBeNull();
    const plan = await repo.planes.crear(datos(destinoId, [1], { nombre: null }), 1);
    expect(plan.nombre).toBeNull();
  });

  it('un segundo crear con un plan activo lanza y no deja filas', async () => {
    const { db, repo, destinoId } = await preparar();
    await repo.planes.crear(datos(destinoId), 1);

    await expect(repo.planes.crear(datos(destinoId), 2)).rejects.toBeInstanceOf(ErrorDatos);
    expect(await contar(db, 'planes')).toBe(1);
    expect(await contar(db, 'plan_tareas')).toBe(3);
  });

  it('la base impone un solo plan activo aunque se salte el repositorio', async () => {
    const { db, repo, destinoId } = await preparar();
    await repo.planes.crear(datos(destinoId), 1);

    await expect(
      db.runAsync(
        "INSERT INTO planes (hora_plan, destino_id, estado, creado_en) VALUES (1, ?, 'activo', 1)",
        [destinoId],
      ),
    ).rejects.toThrow();
  });

  it('rechaza destino archivado, tarea archivada, tarea repetida, lista vacía y ids inexistentes sin dejar filas', async () => {
    const { db, repo, destinoId } = await preparar();
    const archivado = await repo.destinos.crear({ nombre: 'Viejo', trayectoMin: 5 });
    await repo.destinos.archivar(archivado.id);
    const propia = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(propia.id);

    const casos: DatosPlan[] = [
      datos(archivado.id),
      datos(999),
      datos(destinoId, [1, propia.id]),
      datos(destinoId, [1, 1]),
      datos(destinoId, []),
      datos(destinoId, [1, 999]),
      datos(destinoId, [1], { nombre: '   ' }),
      { ...datos(destinoId), tareas: [{ tareaId: 1, duracionMin: 0 }] },
    ];
    for (const caso of casos) {
      await expect(repo.planes.crear(caso, 1)).rejects.toBeInstanceOf(ErrorDatos);
    }
    expect(await contar(db, 'planes')).toBe(0);
    expect(await contar(db, 'plan_tareas')).toBe(0);
  });

  it('reemplazarActivo cambia datos y orden de tareas y conserva estado y creadoEn', async () => {
    const { repo, destinoId } = await preparar();
    const otro = await repo.destinos.crear({ nombre: 'Gym', trayectoMin: 15 });
    const plan = await repo.planes.crear(datos(destinoId, [1, 2, 3]), 777);

    const cambiado = await repo.planes.reemplazarActivo(plan.id, {
      nombre: ' Gimnasio ',
      horaPlan: 20_000,
      destinoId: otro.id,
      tareas: [
        { tareaId: 5, duracionMin: 7 },
        { tareaId: 2, duracionMin: 9 },
      ],
    });

    expect(cambiado).toMatchObject({
      id: plan.id,
      nombre: 'Gimnasio',
      horaPlan: 20_000,
      destinoId: otro.id,
      estado: 'activo',
      minutosTarde: null,
      creadoEn: 777,
    });
    expect(cambiado.tareas.map((t) => [t.tareaId, t.duracionMin])).toEqual([
      [5, 7],
      [2, 9],
    ]);
    expect(await repo.planes.obtenerActivo()).toEqual(cambiado);
  });

  it('reemplazarActivo fallido deja el plan intacto', async () => {
    const { db, repo, destinoId } = await preparar();
    const plan = await repo.planes.crear(datos(destinoId, [1, 2, 3]), 777);

    await expect(
      repo.planes.reemplazarActivo(plan.id, datos(destinoId, [4, 999], { nombre: 'Nuevo' })),
    ).rejects.toBeInstanceOf(ErrorDatos);

    expect(await repo.planes.obtenerActivo()).toEqual(plan);
    expect(await contar(db, 'plan_tareas')).toBe(3);
  });

  it('reemplazarActivo lanza si el plan no está activo o no existe', async () => {
    const { repo, destinoId } = await preparar();
    const plan = await repo.planes.crear(datos(destinoId), 1);
    await repo.planes.cancelar(plan.id);

    await expect(repo.planes.reemplazarActivo(plan.id, datos(destinoId))).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.planes.reemplazarActivo(999, datos(destinoId))).rejects.toBeInstanceOf(ErrorDatos);
  });

  it('cancelar pasa a cancelado, solo desde activo, y permite crear otro plan', async () => {
    const { repo, destinoId } = await preparar();
    const plan = await repo.planes.crear(datos(destinoId), 1);
    await repo.planes.cancelar(plan.id);

    expect(await repo.planes.obtenerActivo()).toBeNull();
    await expect(repo.planes.cancelar(plan.id)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.planes.terminar(plan.id, 0)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.planes.cancelar(999)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.planes.crear(datos(destinoId), 2)).resolves.toMatchObject({ estado: 'activo' });
    const [historico] = await repo.planes.listarHistorial();
    expect(historico).toMatchObject({ id: plan.id, estado: 'cancelado', minutosTarde: null });
  });

  it('terminar guarda 0, 12 o null y solo funciona desde activo', async () => {
    const { repo, destinoId } = await preparar();
    const resultados: (number | null)[] = [];
    for (const minutosTarde of [0, 12, null]) {
      const plan = await repo.planes.crear(datos(destinoId, [1], { horaPlan: 1_000 + resultados.length }), 1);
      await repo.planes.terminar(plan.id, minutosTarde);
      await expect(repo.planes.terminar(plan.id, 5)).rejects.toBeInstanceOf(ErrorDatos);
      await expect(repo.planes.cancelar(plan.id)).rejects.toBeInstanceOf(ErrorDatos);
      resultados.push(minutosTarde);
    }

    const historial = await repo.planes.listarHistorial();
    expect(historial.map((p) => [p.estado, p.minutosTarde])).toEqual([
      ['terminado', null],
      ['terminado', 12],
      ['terminado', 0],
    ]);
  });

  it('terminar rechaza minutos de retraso inválidos sin cambiar el plan', async () => {
    const { repo, destinoId } = await preparar();
    const plan = await repo.planes.crear(datos(destinoId), 1);

    await expect(repo.planes.terminar(plan.id, -1)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.planes.terminar(plan.id, 1.5)).rejects.toBeInstanceOf(ErrorDatos);
    expect((await repo.planes.obtenerActivo())?.id).toBe(plan.id);
  });

  it('listarHistorial ordena por hora_plan descendente y excluye el activo', async () => {
    const { repo, destinoId } = await preparar();
    const horas = [5_000, 9_000, 7_000];
    for (const horaPlan of horas) {
      const plan = await repo.planes.crear(datos(destinoId, [1], { horaPlan }), 1);
      await repo.planes.cancelar(plan.id);
    }
    await repo.planes.crear(datos(destinoId, [1], { horaPlan: 99_000 }), 1);

    const historial = await repo.planes.listarHistorial();
    expect(historial.map((p) => p.horaPlan)).toEqual([9_000, 7_000, 5_000]);
    expect(historial.every((p) => p.tareas.length === 1)).toBe(true);
  });

  it('el plan histórico sigue mostrando una tarea archivada y la duración que se previó', async () => {
    const { repo, destinoId } = await preparar();
    const propia = await repo.tareas.crear({ nombre: 'Leer', estimacionMin: 5 });
    const plan = await repo.planes.crear(
      { nombre: null, horaPlan: 1, destinoId, tareas: [{ tareaId: propia.id, duracionMin: 14 }] },
      1,
    );
    await repo.planes.terminar(plan.id, 0);
    await repo.tareas.fijarEstimacion(propia.id, 30);
    await repo.tareas.archivar(propia.id);

    const [historico] = await repo.planes.listarHistorial();
    expect(historico.tareas).toEqual([{ tareaId: propia.id, nombre: 'Leer', duracionMin: 14 }]);
  });
});
