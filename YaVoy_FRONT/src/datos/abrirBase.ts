import { openDatabaseAsync } from 'expo-sqlite';

import type { BaseDatos } from '@/datos/baseDatos';
import { migrar } from '@/datos/esquema';

export const NOMBRE_BASE = 'yavoy.db';

let abierta: Promise<BaseDatos> | null = null;

async function abrir(): Promise<BaseDatos> {
  const db = await openDatabaseAsync(NOMBRE_BASE);
  try {
    await db.execAsync('PRAGMA journal_mode = WAL');
    await db.execAsync('PRAGMA foreign_keys = ON');
    await migrar(db);
  } catch (error) {
    await db.closeAsync().catch(() => undefined);
    throw error;
  }
  return db;
}

export function abrirBase(): Promise<BaseDatos> {
  if (!abierta) {
    abierta = abrir().catch((error: unknown) => {
      abierta = null;
      throw error;
    });
  }
  return abierta;
}
