import type { SqlDatabase } from '@/db/types';
import { createAdventureRunsRepository } from '@/db/repositories/adventureRunsRepository';
import { createChildrenRepository } from '@/db/repositories/childrenRepository';
import { createContentPackRepository } from '@/db/repositories/contentPackRepository';
import { createContentRepository } from '@/db/repositories/contentRepository';
import { createCreationsRepository } from '@/db/repositories/creationsRepository';
import { createProgressionRepository } from '@/db/repositories/progressionRepository';
import { createQuestsRepository } from '@/db/repositories/questsRepository';
import { createSessionsRepository } from '@/db/repositories/sessionsRepository';
import { createSyncRepository } from '@/db/repositories/syncRepository';

export interface Repositories {
  adventureRuns: ReturnType<typeof createAdventureRunsRepository>;
  children: ReturnType<typeof createChildrenRepository>;
  content: ReturnType<typeof createContentRepository>;
  contentPacks: ReturnType<typeof createContentPackRepository>;
  creations: ReturnType<typeof createCreationsRepository>;
  progression: ReturnType<typeof createProgressionRepository>;
  quests: ReturnType<typeof createQuestsRepository>;
  sessions: ReturnType<typeof createSessionsRepository>;
  sync: ReturnType<typeof createSyncRepository>;
}

export function createRepositories(db: SqlDatabase): Repositories {
  return {
    adventureRuns: createAdventureRunsRepository(db),
    children: createChildrenRepository(db),
    content: createContentRepository(db),
    contentPacks: createContentPackRepository(db),
    creations: createCreationsRepository(db),
    progression: createProgressionRepository(db),
    quests: createQuestsRepository(db),
    sessions: createSessionsRepository(db),
    sync: createSyncRepository(db),
  };
}

export type { SqlDatabase } from '@/db/types';
export { getSqlDatabase, resetSqlDatabaseForTests } from '@/db/database';
export { runMigrations, SCHEMA_VERSION } from '@/db/migrations';
export type { ChildProfile } from '@/parents/types/profile';
