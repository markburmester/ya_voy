export type Parametro = string | number | null;

type ResultadoEscritura = { changes: number; lastInsertRowId: number };

// Cada método con parámetros opcionales se declara como dos sobrecargas: SQLiteDatabase las tiene así
// y una firma con `params?` no es asignable a ellas.
export interface BaseDatos {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string): Promise<ResultadoEscritura>;
  runAsync(sql: string, params: Parametro[]): Promise<ResultadoEscritura>;
  getAllAsync<T>(sql: string): Promise<T[]>;
  getAllAsync<T>(sql: string, params: Parametro[]): Promise<T[]>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
  getFirstAsync<T>(sql: string, params: Parametro[]): Promise<T | null>;
  withTransactionAsync(tarea: () => Promise<void>): Promise<void>;
}
