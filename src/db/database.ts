import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import type { SqlDatabase, SqlValue } from '@/db/types';

const DATABASE_NAME = 'wondersprout.db';

let instance: SqlDatabase | null = null;

function normalizeParams(params?: SqlValue[]): SqlValue[] {
  return params ?? [];
}

function adapt(native: SQLiteDatabase): SqlDatabase {
  return {
    execAsync: (source) => native.execAsync(source),
    runAsync: (source, params) => native.runAsync(source, normalizeParams(params)),
    getFirstAsync: (source, params) => native.getFirstAsync(source, normalizeParams(params)),
    getAllAsync: (source, params) => native.getAllAsync(source, normalizeParams(params)),
    withTransactionAsync: (task) => native.withTransactionAsync(task),
  };
}

/**
 * Lazily opens the single local SQLite database. Safe to call from any layer;
 * it produces no network traffic and is the persistent home for all local
 * domain data (children, progression, sessions, sync metadata, outbox).
 */
export async function getSqlDatabase(): Promise<SqlDatabase> {
  if (!instance) {
    const native = await openDatabaseAsync(DATABASE_NAME);
    instance = adapt(native);
  }
  return instance;
}

export function resetSqlDatabaseForTests(): void {
  instance = null;
}
