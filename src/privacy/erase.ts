import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';

export type EraseResult = 'erased' | 'unavailable' | 'failed' | 'cancelled';

export interface EraseService {
  erase(): Promise<'erased' | 'unavailable' | 'failed'>;
}

export const LOCAL_DATABASE_NAME = 'wondersprout.db';

export class AppDataEraser implements EraseService {
  async erase(): Promise<'erased' | 'unavailable' | 'failed'> {
    try {
      await AsyncStorage.clear();
      const deleteDatabase = (SQLite as { deleteDatabaseAsync?: (name: string) => Promise<void> })
        .deleteDatabaseAsync;
      if (typeof deleteDatabase === 'function') {
        await deleteDatabase(LOCAL_DATABASE_NAME);
      }
      return 'erased';
    } catch {
      return 'failed';
    }
  }
}

let activeEraser: EraseService = new AppDataEraser();

export function getEraser(): EraseService {
  return activeEraser;
}

export function setEraserForTesting(eraser: EraseService | null): void {
  activeEraser = eraser ?? new AppDataEraser();
}

export async function eraseLocalData(confirm: boolean): Promise<EraseResult> {
  if (!confirm) {
    return 'cancelled';
  }
  return getEraser().erase();
}
