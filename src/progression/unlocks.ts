import type { ContentPack, LevelDefinition } from '@/data/model/content';

import type { ProgressionState } from '@/progression/types';

export function levelIsUnlocked(
  pack: ContentPack,
  state: ProgressionState,
  level: LevelDefinition,
): boolean {
  if (level.order <= 1) {
    return true;
  }
  const previous = pack.levels.find(
    (entry) => entry.gameId === level.gameId && entry.order === level.order - 1,
  );
  if (!previous) {
    return false;
  }
  return (state.games[level.gameId]?.levels[previous.id]?.plays ?? 0) >= 1;
}

export function unlockedLevelCount(pack: ContentPack, state: ProgressionState, gameId: string) {
  return pack.levels.filter(
    (level) => level.gameId === gameId && levelIsUnlocked(pack, state, level),
  ).length;
}

export function totalLevelCount(pack: ContentPack, gameId: string) {
  return pack.levels.filter((level) => level.gameId === gameId).length;
}
