import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import { migrar } from '@/datos/esquema';
import { crearRepositorio, type Repositorio } from '@/datos/repositorio';
import { ErrorDatos } from '@/datos/tipos';

async function preparar(): Promise<Repositorio> {
  const db = crearBaseEnMemoria();
  await migrar(db);
  return crearRepositorio(db);
}

describe('repositorio.destinos', () => {
  it('el colchón vale 5 por defecto', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: ' Trabajo ', trayectoMin: 30 });

    expect(destino).toEqual({ id: 1, nombre: 'Trabajo', trayectoMin: 30, colchonMin: 5 });
    expect(await repo.destinos.obtener(destino.id)).toEqual(destino);
  });

  it('acepta un colchón explícito, incluido 0', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Gym', trayectoMin: 0, colchonMin: 0 });

    expect(destino).toMatchObject({ trayectoMin: 0, colchonMin: 0 });
  });

  it('actualizar cambia solo los campos presentes', async () => {
    const repo = await preparar();
    const { id } = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
    await repo.destinos.actualizar(id, { trayectoMin: 45 });

    expect(await repo.destinos.obtener(id)).toEqual({
      id,
      nombre: 'Trabajo',
      trayectoMin: 45,
      colchonMin: 5,
    });
  });

  it('actualizar con cambios vacíos no hace nada', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
    await repo.destinos.actualizar(destino.id, {});

    expect(await repo.destinos.obtener(destino.id)).toEqual(destino);
  });

  it('actualizar rechaza valores inválidos sin cambiar nada y ids inexistentes', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });

    await expect(
      repo.destinos.actualizar(destino.id, { nombre: 'Otro', trayectoMin: -1 }),
    ).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.destinos.actualizar(destino.id, { nombre: '  ' })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    await expect(repo.destinos.actualizar(999, { nombre: 'X' })).rejects.toBeInstanceOf(ErrorDatos);
    expect(await repo.destinos.obtener(destino.id)).toEqual(destino);
  });

  it('archivar lo quita de listar pero obtener lo sigue devolviendo; es idempotente', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
    await repo.destinos.archivar(destino.id);
    await repo.destinos.archivar(destino.id);

    expect(await repo.destinos.listar()).toEqual([]);
    expect(await repo.destinos.obtener(destino.id)).toEqual(destino);
    await expect(repo.destinos.archivar(999)).rejects.toBeInstanceOf(ErrorDatos);
  });

  it('listar ordena por nombre sin distinguir mayúsculas', async () => {
    const repo = await preparar();
    await repo.destinos.crear({ nombre: 'banco', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'Zapatería', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'Almacén', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'casa', trayectoMin: 5 });

    expect((await repo.destinos.listar()).map((d) => d.nombre)).toEqual([
      'Almacén',
      'banco',
      'casa',
      'Zapatería',
    ]);
  });

  it('listar ordena con criterio de español y desempata por id', async () => {
    const repo = await preparar();
    await repo.destinos.crear({ nombre: 'Zapatería', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'Álamo', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'Ñandú', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'nuria', trayectoMin: 5 });
    await repo.destinos.crear({ nombre: 'Olmo', trayectoMin: 5 });
    const primero = await repo.destinos.crear({ nombre: 'Casa', trayectoMin: 5 });
    const segundo = await repo.destinos.crear({ nombre: 'casa', trayectoMin: 9 });
    const archivado = await repo.destinos.crear({ nombre: 'Bar', trayectoMin: 5 });
    await repo.destinos.archivar(archivado.id);

    const nombres = (await repo.destinos.listar()).map((d) => d.nombre);
    expect(nombres).toEqual(['Álamo', 'Casa', 'casa', 'nuria', 'Ñandú', 'Olmo', 'Zapatería']);
    const ids = (await repo.destinos.listar()).map((d) => d.id);
    expect(ids.indexOf(primero.id)).toBeLessThan(ids.indexOf(segundo.id));
    expect(ids).not.toContain(archivado.id);
  });

  it('actualizar rechaza un destino archivado sin cambiar nada', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
    await repo.destinos.archivar(destino.id);

    await expect(repo.destinos.actualizar(destino.id, {})).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.destinos.actualizar(destino.id, { trayectoMin: 45 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    expect(await repo.destinos.obtener(destino.id)).toEqual(destino);
  });

  it('actualizar sigue funcionando con un destino activo', async () => {
    const repo = await preparar();
    const destino = await repo.destinos.crear({ nombre: 'Trabajo', trayectoMin: 30 });
    await repo.destinos.actualizar(destino.id, { trayectoMin: 35 });

    expect(await repo.destinos.obtener(destino.id)).toEqual({ ...destino, trayectoMin: 35 });
    await expect(repo.destinos.actualizar(999, { nombre: 'X' })).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.destinos.actualizar(destino.id, { trayectoMin: -2 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
  });

  it('crear rechaza valores negativos, no enteros y nombres vacíos', async () => {
    const repo = await preparar();
    await expect(repo.destinos.crear({ nombre: 'X', trayectoMin: -1 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    await expect(
      repo.destinos.crear({ nombre: 'X', trayectoMin: 5, colchonMin: -1 }),
    ).rejects.toBeInstanceOf(ErrorDatos);
    await expect(repo.destinos.crear({ nombre: 'X', trayectoMin: 1.5 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    await expect(repo.destinos.crear({ nombre: ' ', trayectoMin: 5 })).rejects.toBeInstanceOf(
      ErrorDatos,
    );
    expect(await repo.destinos.listar()).toEqual([]);
  });
});
