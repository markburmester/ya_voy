import { crearBaseEnMemoria } from '../../pruebas/baseEnMemoria';
import type { BaseDatos } from '@/datos/baseDatos';
import { MIGRACIONES, VERSION_ESQUEMA, migrar } from '@/datos/esquema';
import { TAREAS_PREDEFINIDAS } from '@/datos/semilla';
import { ErrorDatos } from '@/datos/tipos';

async function version(db: BaseDatos): Promise<number> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return fila?.user_version ?? -1;
}

async function nombresDeTablas(db: BaseDatos): Promise<string[]> {
  const filas = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  return filas.map((f) => f.name);
}

describe('migrar', () => {
  it('en una base nueva fija la versión, crea las seis tablas y los ajustes por defecto', async () => {
    const db = crearBaseEnMemoria();
    await migrar(db);

    expect(VERSION_ESQUEMA).toBe(2);
    expect(await version(db)).toBe(VERSION_ESQUEMA);
    expect(await nombresDeTablas(db)).toEqual([
      'ajustes',
      'destinos',
      'mediciones',
      'plan_tareas',
      'planes',
      'tareas',
    ]);
    const ajustes = await db.getFirstAsync<{ margen_min: number; preaviso_min: number }>(
      'SELECT margen_min, preaviso_min FROM ajustes',
    );
    expect(ajustes).toEqual({ margen_min: 10, preaviso_min: 10 });
  });

  it('siembra las seis tareas predefinidas en orden', async () => {
    const db = crearBaseEnMemoria();
    await migrar(db);

    const filas = await db.getAllAsync<{
      nombre: string;
      orden: number;
      estimacion_min: number;
      predefinida: number;
    }>('SELECT nombre, orden, estimacion_min, predefinida FROM tareas ORDER BY orden');
    expect(filas).toHaveLength(6);
    expect(filas.map((f) => f.orden)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(filas.every((f) => f.predefinida === 1)).toBe(true);
    expect(filas.map((f) => ({ nombre: f.nombre, estimacionMin: f.estimacion_min }))).toEqual(
      TAREAS_PREDEFINIDAS,
    );
  });

  it('es idempotente', async () => {
    const db = crearBaseEnMemoria();
    await migrar(db);
    await migrar(db);

    const total = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM tareas');
    expect(total?.n).toBe(6);
    expect(await version(db)).toBe(VERSION_ESQUEMA);
  });

  it('rechaza una base creada por una app más nueva', async () => {
    const db = crearBaseEnMemoria();
    await db.execAsync(`PRAGMA user_version = ${VERSION_ESQUEMA + 1}`);

    await expect(migrar(db)).rejects.toBeInstanceOf(ErrorDatos);
    expect(await nombresDeTablas(db)).toEqual([]);
  });

  describe('con migraciones sustituidas', () => {
    const originales = [...MIGRACIONES];

    afterEach(() => {
      MIGRACIONES.splice(0, MIGRACIONES.length, ...originales);
    });

    it('una migración que falla a mitad no deja tablas ni sube la versión', async () => {
      MIGRACIONES.splice(0, MIGRACIONES.length, async (db) => {
        await db.execAsync('CREATE TABLE a (id INTEGER)');
        await db.execAsync('CREATE TABLE sintaxis invalida');
      });
      const db = crearBaseEnMemoria();

      await expect(migrar(db)).rejects.toThrow();
      expect(await nombresDeTablas(db)).toEqual([]);
      expect(await version(db)).toBe(0);
    });

    it('migra de la versión 1 a la 2 conservando datos y con onboarding_hecho en 0', async () => {
      MIGRACIONES.splice(1);
      const db = crearBaseEnMemoria();
      await migrar(db);
      expect(await version(db)).toBe(1);
      await db.runAsync('UPDATE tareas SET estimacion_min = 40 WHERE orden = 1');

      MIGRACIONES.splice(0, MIGRACIONES.length, ...originales);
      await migrar(db);
      await migrar(db);

      expect(await version(db)).toBe(2);
      const total = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM tareas');
      expect(total?.n).toBe(6);
      const primera = await db.getFirstAsync<{ estimacion_min: number }>(
        'SELECT estimacion_min FROM tareas WHERE orden = 1',
      );
      expect(primera?.estimacion_min).toBe(40);
      const ajustes = await db.getFirstAsync<{
        margen_min: number;
        preaviso_min: number;
        onboarding_hecho: number;
      }>('SELECT margen_min, preaviso_min, onboarding_hecho FROM ajustes');
      expect(ajustes).toEqual({ margen_min: 10, preaviso_min: 10, onboarding_hecho: 0 });
    });

    it('aplica solo las migraciones que faltan y conserva los datos', async () => {
      const db = crearBaseEnMemoria();
      await migrar(db);
      await db.runAsync('INSERT INTO destinos (nombre, trayecto_min) VALUES (?, ?)', ['Trabajo', 30]);

      MIGRACIONES.push(async (base) => {
        await base.execAsync('ALTER TABLE destinos ADD COLUMN nota TEXT');
      });
      await migrar(db);

      expect(await version(db)).toBe(3);
      const destino = await db.getFirstAsync<{
        nombre: string;
        trayecto_min: number;
        nota: string | null;
      }>('SELECT nombre, trayecto_min, nota FROM destinos');
      expect(destino).toEqual({ nombre: 'Trabajo', trayecto_min: 30, nota: null });
      const total = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM tareas');
      expect(total?.n).toBe(6);
    });
  });
});
