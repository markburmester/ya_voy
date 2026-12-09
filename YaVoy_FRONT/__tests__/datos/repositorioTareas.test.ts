import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos } from '@/datos/tipos';

async function preparar(): Promise<Repositorio> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  return crearRepositorio(db);
}

async function planConTarea(repo: Repositorio, tareaId: number): Promise<number> {
  const destino = await repo.destinos.crear({ nombre: 'Casa', trayectoMin: 10 });
  const plan = await repo.planes.crear(
    { nombre: null, horaPlan: 1_000, destinoId: destino.id, tareas: [{ tareaId, duracionMin: 10 }] },
    500,
  );
  return plan.id;
}

describe('repositorio.tareas', () => {
  it('crea una tarea propia al final del orden y no predefinida', async () => {
    const repo = await preparar();
    const tarea = await repo.tareas.crear({ nombre: '  Leer  ', estimacionMin: 20 });

    expect(tarea).toEqual({ id: 7, nombre: 'Leer', orden: 7, estimacionMin: 20, predefinida: false });
    expect(await repo.tareas.obtener(7)).toEqual(tarea);
  });

  it('el orden de una tarea nueva cuenta también las archivadas', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);
    const b = await repo.tareas.crear({ nombre: 'B', estimacionMin: 5 });

    expect(b.orden).toBe(a.orden + 1);
  });

  it('listar excluye las archivadas y ordena por orden', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.crear({ nombre: 'B', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);

    const lista = await repo.tareas.listar();
    expect(lista.map((t) => t.nombre)).toEqual([
      'Ducha con pelo',
      'Ducha rápida',
      'Vestirse',
      'Maquillarse',
      'Comer algo',
      'Preparar bolso',
      'B',
    ]);
  });

  it('obtener devuelve una archivada y null si no existe', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);

    expect(await repo.tareas.obtener(a.id)).toEqual(a);
    expect(await repo.tareas.obtener(999)).toBeNull();
  });

  it('archivar una predefinida lanza y no la toca', async () => {
    const repo = await preparar();
    await expect(repo.tareas.archivar(1)).rejects.toBeInstanceOf(ErrorDatos);
    expect((await repo.tareas.listar()).map((t) => t.id)).toContain(1);
  });

  it('archivar una tarea inexistente lanza y archivar dos veces no hace nada', async () => {
    const repo = await preparar();
    await expect(repo.tareas.archivar(999)).rejects.toBeInstanceOf(ErrorDatos);
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);
    await expect(repo.tareas.archivar(a.id)).resolves.toBeUndefined();
  });

  it('archivar conserva las mediciones y los planes que apuntan a la tarea', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.mediciones.registrar(a.id, 7, 100);
    const planId = await planConTarea(repo, a.id);
    await repo.planes.cancelar(planId);

    await repo.tareas.archivar(a.id);

    expect(await repo.mediciones.ultimas(a.id, 5)).toHaveLength(1);
    const [plan] = await repo.planes.listarHistorial();
    expect(plan.tareas).toEqual([{ tareaId: a.id, nombre: 'A', duracionMin: 10 }]);
  });

  it('renombrar recorta el nombre y no toca orden ni estimación', async () => {
    const repo = await preparar();
    await repo.tareas.renombrar(1, '  Ducha larga ');

    expect(await repo.tareas.obtener(1)).toEqual({
      id: 1,
      nombre: 'Ducha larga',
      orden: 1,
      estimacionMin: 25,
      predefinida: true,
    });
  });

  it('renombrar rechaza nombres vacíos o ids inexistentes', async () => {
    const repo = await preparar();
    await expect(repo.tareas.renombrar(1, '   ')).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.renombrar(999, 'X')).rejects.toBeInstanceOf(ErrorDatos);
    expect((await repo.tareas.obtener(1))?.nombre).toBe('Ducha con pelo');
  });

  it('fijarEstimacion acepta enteros positivos y rechaza 0, decimales e inexistentes', async () => {
    const repo = await preparar();
    await repo.tareas.fijarEstimacion(1, 40);
    expect((await repo.tareas.obtener(1))?.estimacionMin).toBe(40);

    await expect(repo.tareas.fijarEstimacion(1, 0)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.fijarEstimacion(1, 2.5)).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.fijarEstimacion(999, 5)).rejects.toBeInstanceOf(ErrorDatos);
    expect((await repo.tareas.obtener(1))?.estimacionMin).toBe(40);
  });

  it('crear rechaza nombre vacío y estimaciones inválidas sin escribir', async () => {
    const repo = await preparar();
    await expect(repo.tareas.crear({ nombre: ' ', estimacionMin: 5 })).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.crear({ nombre: 'X', estimacionMin: 0 })).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.crear({ nombre: 'X', estimacionMin: 2.5 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    expect(await repo.tareas.listar()).toHaveLength(6);
  });

  it('renombrar y fijarEstimacion rechazan una tarea archivada sin escribir nada', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);

    await expect(repo.tareas.renombrar(a.id, 'B')).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.fijarEstimacion(a.id, 9)).rejects.toBeInstanceOf(ErrorDatos);
    expect(await repo.tareas.obtener(a.id)).toEqual(a);
  });

  it('renombrar y fijarEstimacion sobre una archivada con argumento inválido también lanzan ErrorDatos', async () => {
    const repo = await preparar();
    const a = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.archivar(a.id);

    await expect(repo.tareas.renombrar(a.id, '   ')).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.tareas.fijarEstimacion(a.id, 0)).rejects.toBeInstanceOf(ErrorDatos);
    expect(await repo.tareas.obtener(a.id)).toEqual(a);
  });

  it('renombrar y fijarEstimacion siguen funcionando en predefinidas y propias activas', async () => {
    const repo = await preparar();
    const propia = await repo.tareas.crear({ nombre: 'A', estimacionMin: 5 });
    await repo.tareas.renombrar(propia.id, 'A2');
    await repo.tareas.fijarEstimacion(propia.id, 6);
    await repo.tareas.renombrar(1, 'Ducha');
    await repo.tareas.fijarEstimacion(1, 26);

    expect(await repo.tareas.obtener(propia.id)).toEqual({ ...propia, nombre: 'A2', estimacionMin: 6 });
    expect(await repo.tareas.obtener(1)).toEqual({
      id: 1,
      nombre: 'Ducha',
      orden: 1,
      estimacionMin: 26,
      predefinida: true,
    });
  });
});
