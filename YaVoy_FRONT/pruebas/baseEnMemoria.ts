import { DatabaseSync } from 'node:sqlite';

import type { BaseDatos, Parametro } from '@/datos/baseDatos';

export function crearBaseEnMemoria(): BaseDatos {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');

  return {
    async execAsync(sql) {
      db.exec(sql);
    },
    async runAsync(sql, params: Parametro[] = []) {
      const resultado = db.prepare(sql).run(...params);
      return { changes: Number(resultado.changes), lastInsertRowId: Number(resultado.lastInsertRowid) };
    },
    async getAllAsync<T>(sql: string, params: Parametro[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    async getFirstAsync<T>(sql: string, params: Parametro[] = []) {
      return (db.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async withTransactionAsync(tarea) {
      db.exec('BEGIN');
      try {
        await tarea();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
