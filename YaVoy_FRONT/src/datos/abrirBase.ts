import { Platform } from 'react-native';
import { openDatabaseAsync } from 'expo-sqlite';

import type { BaseDatos } from '@/datos/baseDatos';
import { migrar } from '@/datos/esquema';

export const NOMBRE_BASE = 'yavoy.db';

export interface OpcionesReintento {
  intentos: number;
  esperaMs: number;
  esperar: (ms: number) => Promise<void>;
}

const OPCIONES_POR_DEFECTO: OpcionesReintento = {
  intentos: 10,
  esperaMs: 500,
  esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
};

// En web, OPFS da un solo handle por archivo: una carga anterior que aún no ha muerto lo retiene.
function esHandleOcupado(error: unknown): boolean {
  if (Platform.OS !== 'web') return false;
  const mensaje = error instanceof Error ? error.message : String(error);
  return mensaje.includes('createSyncAccessHandle') || mensaje.includes('Access Handle');
}

export async function abrirConReintento<T>(
  abrir: () => Promise<T>,
  opciones: Partial<OpcionesReintento> = {},
): Promise<T> {
  const { intentos, esperaMs, esperar } = { ...OPCIONES_POR_DEFECTO, ...opciones };
  for (let intento = 1; ; intento++) {
    try {
      return await abrir();
    } catch (error) {
      if (intento >= intentos || !esHandleOcupado(error)) throw error;
      await esperar(esperaMs);
    }
  }
}

let abierta: Promise<BaseDatos> | null = null;

async function abrir(): Promise<BaseDatos> {
  const db = await abrirConReintento(() => openDatabaseAsync(NOMBRE_BASE));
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
