import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import {
  cancelarAvisosDelPlan,
  permisosCompletos,
  programarAvisosDelPlan,
  type EstadoPermisos,
  type GestorPermisos,
  type ProgramadorAvisos,
} from '@/avisos/avisosPlan';
import { armarAvisos, type AvisoProgramable } from '@/avisos/programacion';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import type { Plan } from '@/datos/tipos';

const HORA_PLAN = new Date(2026, 11, 14, 20, 0).getTime();
const AHORA = new Date(2026, 11, 14, 12, 0).getTime();

async function preparar(): Promise<{ repo: Repositorio; plan: Plan }> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  const repo = crearRepositorio(db);
  await repo.ajustes.guardar({ margenMin: 10, preavisoMin: 10 });
  const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 25, colchonMin: 5 });
  const plan = await repo.planes.crear(
    { nombre: null, horaPlan: HORA_PLAN, destinoId: destino.id, tareas: [{ tareaId: 1, duracionMin: 30 }, { tareaId: 2, duracionMin: 20 }] },
    1,
  );
  return { repo, plan };
}

function simulados(opciones: { programarFalla?: number; cancelarFalla?: number | 'siempre' } = {}) {
  const llamadas: string[] = [];
  const programados: AvisoProgramable[] = [];
  let cancelaciones = 0;
  const programador: ProgramadorAvisos = {
    async programar(aviso) {
      if (opciones.programarFalla !== undefined && programados.length === opciones.programarFalla) {
        throw new Error('fallo al programar');
      }
      llamadas.push('programar');
      programados.push(aviso);
    },
    async cancelarTodos() {
      cancelaciones += 1;
      llamadas.push('cancelar');
      if (opciones.cancelarFalla === 'siempre' || opciones.cancelarFalla === cancelaciones) {
        throw new Error('fallo al cancelar');
      }
      programados.length = 0;
    },
  };
  return { programador, llamadas, programados };
}

function permisos(estado: EstadoPermisos | Error): GestorPermisos {
  return {
    consultar: async () => {
      if (estado instanceof Error) throw estado;
      return estado;
    },
    pedir: async () => ({ notificaciones: true, alarmasExactas: true }),
  };
}

const TODO = { notificaciones: true, alarmasExactas: true };

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('permisosCompletos', () => {
  it('exige notificaciones y alarmas exactas', () => {
    expect(permisosCompletos(TODO)).toBe(true);
    expect(permisosCompletos({ notificaciones: true, alarmasExactas: false })).toBe(false);
    expect(permisosCompletos({ notificaciones: false, alarmasExactas: true })).toBe(false);
  });
});

describe('programarAvisosDelPlan', () => {
  it('cancela, programa los avisos de armarAvisos en orden y devuelve el resumen', async () => {
    const { repo, plan } = await preparar();
    const { programador, llamadas, programados } = simulados();
    const res = await programarAvisosDelPlan({ plan, repo, programador, permisos: permisos(TODO), ahora: AHORA });
    const esperados = armarAvisos({
      planId: plan.id,
      horaPlan: HORA_PLAN,
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
      preavisoMin: 10,
      tareas: plan.tareas,
      ahora: AHORA,
    });
    expect(llamadas.filter((l) => l === 'cancelar')).toHaveLength(1);
    expect(llamadas[0]).toBe('cancelar');
    expect(programados).toEqual(esperados);
    expect(res).toEqual({ estado: 'programados', cantidad: esperados.length, alarmasExactas: true });
  });

  it('reprogramar cancela antes de cada programación y deja solo los de la segunda llamada', async () => {
    const { repo, plan } = await preparar();
    const { programador, llamadas, programados } = simulados();
    const args = { plan, repo, programador, permisos: permisos(TODO) };
    await programarAvisosDelPlan({ ...args, ahora: AHORA });
    const segunda = await programarAvisosDelPlan({ ...args, ahora: HORA_PLAN - 3_600_000 });
    expect(llamadas.filter((l) => l === 'cancelar')).toHaveLength(2);
    expect(llamadas.indexOf('cancelar', 1)).toBeGreaterThan(llamadas.indexOf('programar'));
    expect(segunda.estado === 'programados' && segunda.cantidad).toBe(programados.length);
    expect(programados.every((a) => a.instante > HORA_PLAN - 3_600_000)).toBe(true);
  });

  it.each([
    ['sin notificaciones', permisos({ notificaciones: false, alarmasExactas: true })],
    ['consultar lanza', permisos(new Error('x'))],
  ])('sin permiso (%s) cancela y no programa', async (_nombre, gestor) => {
    const { repo, plan } = await preparar();
    const { programador, llamadas } = simulados();
    const res = await programarAvisosDelPlan({ plan, repo, programador, permisos: gestor, ahora: AHORA });
    expect(res).toEqual({ estado: 'sin-permiso' });
    expect(llamadas).toEqual(['cancelar']);
  });

  it('si programar falla a mitad devuelve error y vuelve a cancelar', async () => {
    const { repo, plan } = await preparar();
    const { programador, llamadas, programados } = simulados({ programarFalla: 2 });
    const res = await programarAvisosDelPlan({ plan, repo, programador, permisos: permisos(TODO), ahora: AHORA });
    expect(res).toEqual({ estado: 'error' });
    expect(llamadas.filter((l) => l === 'cancelar')).toHaveLength(2);
    expect(llamadas[llamadas.length - 1]).toBe('cancelar');
    expect(programados).toEqual([]);
  });

  it('si el destino no existe devuelve error sin tocar lo programado', async () => {
    const { repo, plan } = await preparar();
    const { programador, llamadas } = simulados();
    const res = await programarAvisosDelPlan({
      plan: { ...plan, destinoId: 999 },
      repo,
      programador,
      permisos: permisos(TODO),
      ahora: AHORA,
    });
    expect(res).toEqual({ estado: 'error' });
    expect(llamadas).toEqual([]);
  });

  it('si la limpieza también falla sigue devolviendo error', async () => {
    const { repo, plan } = await preparar();
    const { programador } = simulados({ programarFalla: 1, cancelarFalla: 2 });
    const res = await programarAvisosDelPlan({ plan, repo, programador, permisos: permisos(TODO), ahora: AHORA });
    expect(res).toEqual({ estado: 'error' });
  });

  it('sin alarma exacta programa igual y lo indica', async () => {
    const { repo, plan } = await preparar();
    const { programador, programados } = simulados();
    const res = await programarAvisosDelPlan({
      plan,
      repo,
      programador,
      permisos: permisos({ notificaciones: true, alarmasExactas: false }),
      ahora: AHORA,
    });
    expect(programados.length).toBeGreaterThan(0);
    expect(res).toEqual({ estado: 'programados', cantidad: programados.length, alarmasExactas: false });
  });
});

describe('cancelarAvisosDelPlan', () => {
  it('llama una vez a cancelarTodos y propaga el error', async () => {
    const { programador, llamadas } = simulados();
    await cancelarAvisosDelPlan(programador);
    expect(llamadas).toEqual(['cancelar']);
    const roto = simulados({ cancelarFalla: 'siempre' });
    await expect(cancelarAvisosDelPlan(roto.programador)).rejects.toThrow('fallo al cancelar');
  });
});
