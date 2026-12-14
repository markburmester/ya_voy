import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { programarAvisosDelPlan, type ProgramadorAvisos } from '@/avisos/avisosPlan';
import type { AvisoProgramable } from '@/avisos/programacion';
import { cancelarPlanActivo } from '@/avisos/cancelarPlan';
import { migrar } from '@/datos/esquema';
import { crearRepositorio } from '@/datos/repositorio';

const HORA = Date.UTC(2030, 0, 1, 20, 0);

async function preparar() {
  const db = crearBaseEnMemoria();
  await migrar(db);
  const repo = crearRepositorio(db);
  const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 25 });
  const plan = await repo.planes.crear(
    { nombre: null, horaPlan: HORA, destinoId: destino.id, tareas: [{ tareaId: 1, duracionMin: 30 }] },
    1,
  );
  return { repo, plan, destino, db };
}

function programador(cancelarLanza = false) {
  const llamadas: string[] = [];
  const programar = jest.fn(async (aviso: AvisoProgramable) => {
    llamadas.push(`programar:${aviso.instante}`);
  });
  const cancelarTodos = jest.fn(async () => {
    llamadas.push('cancelar');
    if (cancelarLanza) {
      throw new Error('fallo');
    }
  });
  const p: ProgramadorAvisos = { programar, cancelarTodos };
  return { p, cancelarTodos, programar, llamadas };
}

describe('cancelarPlanActivo', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('deja el plan cancelado y cancela los avisos una vez', async () => {
    const { repo, plan } = await preparar();
    const { p, cancelarTodos } = programador();
    expect(await cancelarPlanActivo({ repo, programador: p, planId: plan.id })).toBe('ok');
    expect(await repo.planes.obtenerActivo()).toBeNull();
    expect((await repo.planes.listarHistorial())[0].estado).toBe('cancelado');
    expect(cancelarTodos).toHaveBeenCalledTimes(1);
  });

  it('si el plan ya no está activo, error y sin tocar los avisos', async () => {
    const { repo, plan } = await preparar();
    await repo.planes.cancelar(plan.id);
    const { p, cancelarTodos } = programador();
    expect(await cancelarPlanActivo({ repo, programador: p, planId: plan.id })).toBe('error');
    expect(cancelarTodos).not.toHaveBeenCalled();
  });

  it('si cancelarTodos lanza, el plan sigue cancelado', async () => {
    const { repo, plan } = await preparar();
    const { p } = programador(true);
    expect(await cancelarPlanActivo({ repo, programador: p, planId: plan.id })).toBe('avisosNoQuitados');
    expect((await repo.planes.listarHistorial())[0].estado).toBe('cancelado');
  });
});

describe('editar un plan reprograma los avisos', () => {
  it('cancela y programa solo los del nuevo horario, conservando id, estado y creadoEn', async () => {
    const { repo, plan } = await preparar();
    const ahora = HORA - 6 * 3_600_000;
    const permisos = {
      consultar: async () => ({ notificaciones: true, alarmasExactas: true }),
      pedir: async () => ({ notificaciones: true, alarmasExactas: true }),
    };
    const primero = programador();
    await programarAvisosDelPlan({ plan, repo, programador: primero.p, permisos, ahora });
    const antiguosAvisos = primero.programar.mock.calls.map(([aviso]) => aviso);
    const antiguos = antiguosAvisos.map((aviso) => aviso.instante);
    expect(antiguos.length).toBeGreaterThan(0);

    const nuevaHora = HORA + 2 * 3_600_000;
    const editado = await repo.planes.reemplazarActivo(plan.id, {
      nombre: 'Nuevo',
      horaPlan: nuevaHora,
      destinoId: plan.destinoId,
      tareas: [{ tareaId: 2, duracionMin: 10 }],
    });
    expect(editado).toMatchObject({ id: plan.id, estado: 'activo', creadoEn: plan.creadoEn, horaPlan: nuevaHora });

    const segundo = programador();
    await programarAvisosDelPlan({ plan: editado, repo, programador: segundo.p, permisos, ahora });
    const nuevosAvisos = segundo.programar.mock.calls.map(([aviso]) => aviso);
    const nuevos = nuevosAvisos.map((aviso) => aviso.instante);
    expect(segundo.llamadas[0]).toBe('cancelar');
    expect(nuevos.length).toBeGreaterThan(0);
    expect(nuevosAvisos.filter((n) => antiguosAvisos.some((a) => a.tipo === n.tipo && a.instante === n.instante))).toEqual([]);
    expect(Math.max(...nuevos)).toBeGreaterThan(Math.max(...antiguos));
  });
});
