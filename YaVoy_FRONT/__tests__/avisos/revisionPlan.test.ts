import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import type { ProgramadorAvisos } from '@/avisos/avisosPlan';
import { terminarRevisionDelPlan } from '@/avisos/revisionPlan';
import { migrar } from '@/datos/esquema';
import { crearRepositorio } from '@/datos/repositorio';

async function preparar() {
  const db = crearBaseEnMemoria();
  await migrar(db);
  const repo = crearRepositorio(db);
  const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 25 });
  const plan = await repo.planes.crear(
    { nombre: null, horaPlan: 10_000, destinoId: destino.id, tareas: [{ tareaId: 1, duracionMin: 30 }] },
    1,
  );
  return { repo, plan };
}

function programador(cancelarLanza = false) {
  const cancelarTodos = jest.fn(async () => {
    if (cancelarLanza) {
      throw new Error('fallo');
    }
  });
  const p: ProgramadorAvisos = { programar: jest.fn(), cancelarTodos };
  return { p, cancelarTodos };
}

const cierre = { minutosTarde: 0, mediciones: [], trayectoMin: null };

describe('terminarRevisionDelPlan', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('éxito: ok, plan terminado y avisos cancelados', async () => {
    const { repo, plan } = await preparar();
    const { p, cancelarTodos } = programador();
    expect(await terminarRevisionDelPlan({ repo, programador: p, planId: plan.id, cierre, ahora: 5 })).toBe('ok');
    expect(cancelarTodos).toHaveBeenCalledTimes(1);
    expect(await repo.planes.obtenerActivo()).toBeNull();
    expect((await repo.planes.listarHistorial())[0].estado).toBe('terminado');
  });

  it('cerrarRevision falla: error y sin cancelar', async () => {
    const { repo, plan } = await preparar();
    await repo.planes.cancelar(plan.id);
    const { p, cancelarTodos } = programador();
    expect(await terminarRevisionDelPlan({ repo, programador: p, planId: plan.id, cierre, ahora: 5 })).toBe('error');
    expect(cancelarTodos).not.toHaveBeenCalled();
  });

  it('cancelarTodos falla tras el éxito: ok con el plan terminado', async () => {
    const { repo, plan } = await preparar();
    const { p } = programador(true);
    expect(await terminarRevisionDelPlan({ repo, programador: p, planId: plan.id, cierre, ahora: 5 })).toBe('ok');
    expect((await repo.planes.listarHistorial())[0].estado).toBe('terminado');
  });
});
