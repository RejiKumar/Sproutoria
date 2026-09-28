import type { ChapterDefinition, ContentPack, LevelDefinition } from '@/data/model/content';
import { authoredChaptersForGame, chaptersCoveringBeyond } from '@/data/model/locations';

/**
 * Appending levels to a game is authoring, not a schema change: there is no encoded maximum, so any
 * `--up-to <n>` is reachable. Levels are filled by deterministically rotating the question ids the
 * game already owns, which keeps the bundled pack valid and every previously authored question
 * referenced. New question text is produced separately by `npm run content:generate`.
 */

export const DEFAULT_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 5;

/** How many questions a generated level holds. */
export const QUESTIONS_PER_LEVEL = 5;

export interface ExtendLevelsResult {
  pack: ContentPack;
  addedLevelIds: string[];
  /** Chapters appended so that a game with authored chapters still covers every one of its levels. */
  addedChapterIds: string[];
}

function levelIdFor(gameId: string, order: number): string {
  const gameSlug = gameId.replace(/^game-/, '');
  return `level-${gameSlug}-${order}`;
}

/** Stable difficulty ramp: gentle early, capped later. */
export function difficultyForOrder(order: number): number {
  if (order <= 3) return 1;
  if (order <= 6) return 2;
  if (order <= 10) return 3;
  if (order <= 20) return 4;
  return MAX_DIFFICULTY;
}

/**
 * Picks `count` question ids for a new level by walking the game's existing question ids from a
 * rotating offset, so consecutive levels get different (not identical) question sets.
 */
export function questionIdsForLevel(
  gameQuestionIds: string[],
  order: number,
  count: number = QUESTIONS_PER_LEVEL,
): string[] {
  if (gameQuestionIds.length === 0) return [];
  const start = ((order - 1) * count) % gameQuestionIds.length;
  const picked: string[] = [];
  for (let i = 0; i < count; i += 1) {
    picked.push(gameQuestionIds[(start + i) % gameQuestionIds.length]);
  }
  return picked;
}

/**
 * Extends every game (or one game) to `upTo` levels, appending only the levels that are missing.
 * Existing levels and questions are untouched apart from a difficulty backfill, so the pack gains a
 * complete difficulty ramp without any authored content changing.
 */
export function extendPackLevels(
  pack: ContentPack,
  upTo: number,
  gameId?: string,
): ExtendLevelsResult {
  if (!Number.isInteger(upTo) || upTo < 1) {
    throw new Error(`Level count must be a positive integer, received ${String(upTo)}.`);
  }

  const targetGames = gameId ? pack.games.filter((g) => g.id === gameId) : pack.games;
  if (gameId && targetGames.length === 0) {
    throw new Error(`Unknown game id: ${gameId}.`);
  }
  const targetGameIds = new Set(targetGames.map((game) => game.id));

  const addedLevelIds: string[] = [];
  const extendedGameIds = new Set<string>();
  const levels: LevelDefinition[] = pack.levels.map((level) =>
    targetGameIds.has(level.gameId) && level.difficulty === undefined
      ? { ...level, difficulty: difficultyForOrder(level.order) }
      : level,
  );

  for (const game of targetGames) {
    const gameLevels = levels
      .filter((level) => level.gameId === game.id)
      .sort((a, b) => a.order - b.order);
    const gameQuestionIds = pack.questions
      .filter((question) => question.gameId === game.id)
      .sort((a, b) => a.order - b.order)
      .map((question) => question.id);
    if (gameQuestionIds.length === 0) continue;

    const lastRewardIds = gameLevels.at(-1)?.rewardIds;
    for (let order = gameLevels.length + 1; order <= upTo; order += 1) {
      const id = levelIdFor(game.id, order);
      if (levels.some((level) => level.id === id)) continue;
      levels.push({
        id,
        gameId: game.id,
        order,
        questionIds: questionIdsForLevel(gameQuestionIds, order),
        ...(lastRewardIds ? { rewardIds: [...lastRewardIds] } : {}),
        difficulty: difficultyForOrder(order),
      });
      addedLevelIds.push(id);
    }

    extendedGameIds.add(game.id);
  }

  // Authored chapters are preferred over derived ones when reading a game's chapters, so any level
  // appended past the last authored range would belong to no chapter. Cover the new orders, and move
  // any existing finale onto the last appended chapter so the game still has exactly one.
  const authored = (pack.chapters ?? []).map((chapter): ChapterDefinition => ({ ...chapter }));
  const addedChapterIds: string[] = [];
  for (const gameId of extendedGameIds) {
    const appended = chaptersCoveringBeyond(
      pack,
      gameId,
      Math.min(
        upTo,
        levels
          .filter((level) => level.gameId === gameId)
          .reduce((max, l) => Math.max(max, l.order), 0),
      ),
    );
    if (appended.length === 0) continue;

    const previous = authoredChaptersForGame(pack, gameId);
    const last = appended[appended.length - 1]!;
    last.isFinale = true;
    const finaleId = previous.find((chapter) => chapter.isFinale === true)?.id;
    if (finaleId !== undefined) {
      const index = authored.findIndex((chapter) => chapter.id === finaleId);
      if (index >= 0) delete authored[index]!.isFinale;
    }
    authored.push(...appended);
    addedChapterIds.push(...appended.map((chapter) => chapter.id));
  }

  const result: ContentPack = { ...pack, levels };
  if (addedChapterIds.length > 0) result.chapters = authored;
  return { pack: result, addedLevelIds, addedChapterIds };
}
