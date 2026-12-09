export type SqlValue = string | number | boolean | null;

export interface SqlRunResult {
  lastInsertRowId: number;
  changes: number;
}

/**
 * The persistence seam used by the local-first data layer. The production
 * implementation adapts Expo SQLite; tests supply an in-memory fake with the
 * same surface, so repository logic never depends on a concrete engine.
 */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params?: SqlValue[]): Promise<SqlRunResult>;
  getFirstAsync<T>(source: string, params?: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params?: SqlValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
