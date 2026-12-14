import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { estimarPesimista } from '@/calculo/estimacion';
import type { BaseDatos } from '@/datos/baseDatos';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos, type CierreRevision } from '@/datos/tipos';

type Entorno = { db: BaseDatos; repo: Repositorio; destinoId: number; planId: number };

async function preparar(): Promise<Entorno> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  const repo = crearRepositorio(db);
  const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 25, colchonMin: 7 });
  const plan = await repo.planes.crear(
    {
      nombre: 'Cena',
      horaPlan: 10_000,
      destinoId: destino.id,
      tareas: [
        { tareaId: 1, duracionMin: 30 },
        { tareaId: 3, duracionMin: 20 },
        { tareaId: 6, duracionMin: 15 },
      ],
    },
    1,
  );
  return { db, repo, destinoId: destino.id, planId: plan.id };
}

async function filas<T>(db: BaseDatos, sql: string): Promise<T[]> {
  return db.getAllAsync<T>(sql);
}

const valido: CierreRevision = {
  minutosTarde: 7,
  mediciones: [{ tareaId: 3, minutos: 28 }],
  trayectoMin: 40,
};

describe('repositorio.planes.cerrarRevision', () => {
  it('guarda mediciones, trayecto y cierre', async () => {
    const { db, repo, planId, destinoId } = await preparar();
    await repo.planes.cerrarRevision(planId, valido, 555);

    const [plan] = await repo.planes.listarHistorial();
    expect(plan.estado).toBe('terminado');
    expect(plan.minutosTarde).toBe(7);
    expect(plan.tareas.map((t) => t.duracionMin)).toEqual([30, 20, 15]);
    expect(await filas(db, 'SELECT tarea_id, minutos, medida_en FROM mediciones')).toEqual([
      { tarea_id: 3, minutos: 28, medida_en: 555 },
    ]);
    expect(await repo.destinos.obtener(destinoId)).toMatchObject({ trayectoMin: 40, colchonMin: 7 });
  });

  it('a tiempo y sin cambios', async () => {
    const { db, repo, planId, destinoId } = await preparar();
    await repo.planes.cerrarRevision(planId, { minutosTarde: 0, mediciones: [], trayectoMin: null }, 5);
    const [plan] = await repo.planes.listarHistorial();
    expect(plan).toMatchObject({ estado: 'terminado', minutosTarde: 0 });
    expect(await filas(db, 'SELECT * FROM mediciones')).toEqual([]);
    expect((await repo.destinos.obtener(destinoId))?.trayectoMin).toBe(25);
  });

  it.each<[string, (e: Entorno) => { id: number; cierre: CierreRevision; antes?: () => Promise<void> }]>([
    ['tarea ajena', (e) => ({ id: e.planId, cierre: { ...valido, mediciones: [{ tareaId: 3, minutos: 28 }, { tareaId: 2, minutos: 9 }] } })],
    ['minutos 0', (e) => ({ id: e.planId, cierre: { ...valido, mediciones: [{ tareaId: 3, minutos: 0 }] } })],
    ['tarea repetida', (e) => ({ id: e.planId, cierre: { ...valido, mediciones: [{ tareaId: 3, minutos: 28 }, { tareaId: 3, minutos: 29 }] } })],
    ['plan inexistente', (e) => ({ id: e.planId + 50, cierre: valido })],
    ['plan no activo', (e) => ({ id: e.planId, cierre: valido, antes: () => e.repo.planes.cancelar(e.planId) })],
    ['minutosTarde negativo', (e) => ({ id: e.planId, cierre: { ...valido, minutosTarde: -1 } })],
    ['minutosTarde no entero', (e) => ({ id: e.planId, cierre: { ...valido, minutosTarde: 1.5 } })],
  ])('todo o nada: %s', async (_nombre, armar) => {
    const entorno = await preparar();
    const { id, cierre, antes } = armar(entorno);
    await antes?.();
    await expect(entorno.repo.planes.cerrarRevision(id, cierre, 5)).rejects.toThrow(ErrorDatos);
    const fila = await entorno.db.getFirstAsync<{ estado: string; minutos_tarde: number | null }>(
      'SELECT estado, minutos_tarde FROM planes WHERE id = ?',
      [entorno.planId],
    );
    expect(fila?.estado).toBe(_nombre === 'plan no activo' ? 'cancelado' : 'activo');
    expect(fila?.minutos_tarde).toBeNull();
    expect(await filas(entorno.db, 'SELECT * FROM mediciones')).toEqual([]);
    expect((await entorno.repo.destinos.obtener(entorno.destinoId))?.trayectoMin).toBe(25);
  });

  it('con el destino archivado cierra sin cambiar el trayecto', async () => {
    const { repo, planId, destinoId } = await preparar();
    await repo.destinos.archivar(destinoId);
    await repo.planes.cerrarRevision(planId, valido, 5);
    expect((await repo.destinos.obtener(destinoId))?.trayectoMin).toBe(25);
    expect((await repo.planes.listarHistorial())[0].estado).toBe('terminado');
  });

  it('las mediciones alimentan la estimación pesimista', async () => {
    const { repo, planId } = await preparar();
    await repo.planes.cerrarRevision(planId, valido, 5);
    const ultimas = await repo.mediciones.ultimas(3, 5);
    expect(ultimas).toHaveLength(1);
    expect(ultimas[0]).toMatchObject({ tareaId: 3, minutos: 28 });
    const tarea = await repo.tareas.obtener(3);
    expect(estimarPesimista(
        tarea?.estimacionMin ?? 10,
        ultimas.map((m) => ({ minutos: m.minutos, medidaEn: new Date(m.medidaEn).toISOString() })),
      ).minutos).toBe(28);
  });

  it('deja libre el plan activo y el cerrado entra en el historial', async () => {
    const { repo, planId, destinoId } = await preparar();
    await repo.planes.cerrarRevision(planId, valido, 5);
    expect(await repo.planes.obtenerActivo()).toBeNull();
    await repo.planes.crear(
      { nombre: null, horaPlan: 20_000, destinoId, tareas: [{ tareaId: 1, duracionMin: 10 }] },
      2,
    );
    const historial = await repo.planes.listarHistorial();
    expect(historial.map((p) => p.estado)).toEqual(['terminado']);
  });
});
