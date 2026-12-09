import type { BaseDatos } from '@/datos/baseDatos';
import { TAREAS_PREDEFINIDAS } from '@/datos/semilla';
import { ErrorDatos } from '@/datos/tipos';

const CREAR_TABLAS = `
CREATE TABLE tareas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  orden INTEGER NOT NULL,
  estimacion_min INTEGER NOT NULL CHECK (estimacion_min > 0),
  predefinida INTEGER NOT NULL CHECK (predefinida IN (0, 1)),
  archivada INTEGER NOT NULL DEFAULT 0 CHECK (archivada IN (0, 1))
);
CREATE TABLE mediciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tarea_id INTEGER NOT NULL REFERENCES tareas(id),
  minutos INTEGER NOT NULL CHECK (minutos > 0),
  medida_en INTEGER NOT NULL
);
CREATE INDEX mediciones_por_tarea ON mediciones (tarea_id, medida_en DESC, id DESC);
CREATE TABLE destinos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  trayecto_min INTEGER NOT NULL CHECK (trayecto_min >= 0),
  colchon_min INTEGER NOT NULL DEFAULT 5 CHECK (colchon_min >= 0),
  archivado INTEGER NOT NULL DEFAULT 0 CHECK (archivado IN (0, 1))
);
CREATE TABLE planes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT,
  hora_plan INTEGER NOT NULL,
  destino_id INTEGER NOT NULL REFERENCES destinos(id),
  estado TEXT NOT NULL CHECK (estado IN ('activo', 'cancelado', 'terminado')),
  minutos_tarde INTEGER CHECK (minutos_tarde >= 0),
  creado_en INTEGER NOT NULL
);
CREATE UNIQUE INDEX un_solo_plan_activo ON planes (estado) WHERE estado = 'activo';
CREATE TABLE plan_tareas (
  plan_id INTEGER NOT NULL REFERENCES planes(id) ON DELETE CASCADE,
  posicion INTEGER NOT NULL,
  tarea_id INTEGER NOT NULL REFERENCES tareas(id),
  duracion_min INTEGER NOT NULL CHECK (duracion_min > 0),
  PRIMARY KEY (plan_id, posicion)
);
CREATE TABLE ajustes (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  margen_min INTEGER NOT NULL CHECK (margen_min >= 0),
  preaviso_min INTEGER NOT NULL CHECK (preaviso_min >= 0)
);
INSERT INTO ajustes (id, margen_min, preaviso_min) VALUES (1, 10, 10);
`;

export const MIGRACIONES: ((db: BaseDatos) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(CREAR_TABLAS);
    for (const [indice, tarea] of TAREAS_PREDEFINIDAS.entries()) {
      await db.runAsync(
        'INSERT INTO tareas (nombre, orden, estimacion_min, predefinida) VALUES (?, ?, ?, 1)',
        [tarea.nombre, indice + 1, tarea.estimacionMin],
      );
    }
  },
  async (db) => {
    await db.execAsync(
      'ALTER TABLE ajustes ADD COLUMN onboarding_hecho INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_hecho IN (0, 1))',
    );
  },
];

export const VERSION_ESQUEMA: number = MIGRACIONES.length;

export async function migrar(db: BaseDatos): Promise<void> {
  // Se lee MIGRACIONES.length en vez de VERSION_ESQUEMA para que los tests puedan sustituir las migraciones.
  const objetivo = MIGRACIONES.length;
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const actual = fila?.user_version ?? 0;
  if (actual > objetivo) {
    throw new ErrorDatos(
      `La base tiene la versión ${actual} y esta app solo conoce hasta la ${objetivo}`,
    );
  }
  if (actual === objetivo) {
    return;
  }
  await db.withTransactionAsync(async () => {
    for (const migracion of MIGRACIONES.slice(actual)) {
      await migracion(db);
    }
    await db.execAsync(`PRAGMA user_version = ${objetivo}`);
  });
}
