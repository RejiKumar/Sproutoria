import {
  SKILL_KEYS,
  type ChapterDefinition,
  type ContentPack,
  type LevelDefinition,
  type LocationDefinition,
  type SkillKey,
} from '@/data/model/content';
import { levelsForGame } from '@/game/content';

/**
 * World locations and chapter groupings.
 *
 * Every function here is a pure derivation over the validated content pack. Nothing is cached and
 * nothing is stored: the world must be recomputable from `pack` + progression alone, so it can never
 * drift from the truth the child actually earned. Ordering is always total (authored order first, id
 * as the tie-break) so a pack that omits `order` still renders in a stable sequence.
 */

/** Default chapter size when a game declares no chapters. Ten keeps a chapter a session or two. */
export const DEFAULT_CHAPTER_SIZE = 10;

function byOrderThenId<T extends { order?: number; id: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    const left = a.order ?? Number.MAX_SAFE_INTEGER;
    const right = b.order ?? Number.MAX_SAFE_INTEGER;
    if (left !== right) return left - right;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/** All authored locations, in a stable display order. Empty for a pack that declares none. */
export function allLocations(pack: ContentPack): LocationDefinition[] {
  return byOrderThenId(pack.locations ?? []);
}

/** Look up one location by id. */
export function locationById(
  pack: ContentPack,
  locationId: string,
): LocationDefinition | undefined {
  return (pack.locations ?? []).find((location) => location.id === locationId);
}

/** The canonical `SkillKey` for a skill id, read from the pack rather than inferred from the id. */
export function skillKeyOf(pack: ContentPack, skillId: string): SkillKey | undefined {
  return pack.skills.find((skill) => skill.id === skillId)?.key;
}

/** The skill key a game primarily practises: the first declared skill that resolves. */
export function primarySkillKeyOf(pack: ContentPack, gameId: string): SkillKey | undefined {
  const game = pack.games.find((candidate) => candidate.id === gameId);
  if (!game) return undefined;
  for (const skillId of game.skillIds) {
    const key = skillKeyOf(pack, skillId);
    if (key) return key;
  }
  return undefined;
}

/**
 * The location a game develops, resolved through canonical skill identity: the game's primary
 * skill's location. A game whose skills are all unmapped, or whose skill does not exist, has **no**
 * location rather than an arbitrary one.
 */
export function locationForGame(pack: ContentPack, gameId: string): LocationDefinition | undefined {
  const key = primarySkillKeyOf(pack, gameId);
  if (!key) return undefined;
  return locationForSkillKey(pack, key);
}

/**
 * The location authored for a skill key.
 *
 * Resolution goes through the pack's own `skills` table: the location's `skillId` is looked up to
 * obtain its canonical key, and the keys are compared. The id is never pattern-matched against the
 * key, so renaming a skill id cannot silently rebind a place.
 */
export function locationForSkillKey(
  pack: ContentPack,
  key: SkillKey,
): LocationDefinition | undefined {
  return (pack.locations ?? []).find((location) => skillKeyOf(pack, location.skillId) === key);
}

/** The location a skill id develops, or `undefined` when that skill has no authored place. */
export function locationForSkill(
  pack: ContentPack,
  skillId: string,
): LocationDefinition | undefined {
  const key = skillKeyOf(pack, skillId);
  if (key) return locationForSkillKey(pack, key);
  return (pack.locations ?? []).find((location) => location.skillId === skillId);
}

/** Games that develop a given location, in a stable order. */
export function gamesForLocation(pack: ContentPack, locationId: string): string[] {
  const location = locationById(pack, locationId);
  if (!location) return [];
  const key = skillKeyOf(pack, location.skillId);
  const skillId = location.skillId;
  return pack.games
    .filter((game) =>
      game.skillIds.some((id) => id === skillId || (key && skillKeyOf(pack, id) === key)),
    )
    .map((game) => game.id)
    .sort();
}

/** Every game with its resolved location, in the pack's own game order. */
export function gamesWithLocations(
  pack: ContentPack,
): { gameId: string; locationId: string | null }[] {
  return pack.games.map((game) => {
    const location = locationForGame(pack, game.id);
    return { gameId: game.id, locationId: location ? location.id : null };
  });
}

/** Whether the pack declares at least one location. Consumers use this to choose their fallback. */
export function hasLocations(pack: ContentPack): boolean {
  return (pack.locations?.length ?? 0) > 0;
}

/** Every `SkillKey` the pack actually declares, in canonical order. */
export function declaredSkillKeys(pack: ContentPack): SkillKey[] {
  const declared = new Set<SkillKey>();
  for (const skill of pack.skills) {
    declared.add(skill.key);
  }
  return SKILL_KEYS.filter((key) => declared.has(key));
}

/**
 * Authored chapters for a game, in authored order. Empty when the game declares none, which is the
 * signal to fall back to size-based grouping.
 */
export function authoredChaptersForGame(pack: ContentPack, gameId: string): ChapterDefinition[] {
  return byOrderThenId((pack.chapters ?? []).filter((chapter) => chapter.gameId === gameId));
}

/** A generated chapter, used when a game declares no chapters of its own. */
export interface DerivedChapter {
  id: string;
  gameId: string;
  order: number;
  title: string;
  fromLevel: number;
  toLevel: number;
  isFinale: boolean;
  /** False for a size-based grouping, which is derived rather than authored. */
  authored: boolean;
  levels: LevelDefinition[];
}

/**
 * Chapters for a game: the authored ones when present, otherwise a size-based grouping of the
 * game's existing level order.
 *
 * A game whose level count is not a multiple of the chapter size yields a shorter final chapter,
 * which is marked as the finale. Chapter membership is always expressed as an order range over the
 * level list, so a level belongs to exactly one chapter by construction.
 */
export function chaptersForGame(
  pack: ContentPack,
  gameId: string,
  size: number = DEFAULT_CHAPTER_SIZE,
): DerivedChapter[] {
  const levels = levelsForGame(pack, gameId);
  const authored = authoredChaptersForGame(pack, gameId);

  // A game with no levels has no chapters regardless of what it authored. Returning authored
  // chapters with empty level lists would advertise progress the child can never make.
  if (levels.length === 0) {
    return [];
  }

  const finalOrder = levels[levels.length - 1]!.order;

  if (authored.length > 0) {
    return authored.map((chapter, index) => {
      const inRange = levels.filter(
        (level) => level.order >= chapter.fromLevel && level.order <= chapter.toLevel,
      );
      return {
        ...chapter,
        // An authored chapter is the finale when it says so, otherwise when it is the last one and
        // reaches the game's final level. That keeps a finale meaningful for a single-chapter game.
        isFinale:
          chapter.isFinale === true ||
          (index === authored.length - 1 && chapter.toLevel >= finalOrder),
        authored: true,
        levels: inRange,
      };
    });
  }

  const chapters: DerivedChapter[] = [];
  for (let index = 0; index * size < levels.length; index += 1) {
    const slice = levels.slice(index * size, index * size + size);
    if (slice.length === 0) continue;
    const order = index + 1;
    const fromLevel = slice[0]!.order;
    const toLevel = slice[slice.length - 1]!.order;
    chapters.push({
      id: `${gameId}-chapter-${order}`,
      gameId,
      order,
      title: `Chapter ${order}`,
      fromLevel,
      toLevel,
      isFinale: order === Math.ceil(levels.length / size),
      authored: false,
      levels: slice,
    });
  }
  return chapters;
}

/** The chapter containing a level order, or `undefined` when the order is outside every chapter. */
export function chapterForLevel(
  pack: ContentPack,
  gameId: string,
  levelOrder: number,
): DerivedChapter | undefined {
  return chaptersForGame(pack, gameId).find(
    (chapter) => levelOrder >= chapter.fromLevel && levelOrder <= chapter.toLevel,
  );
}

/** Whether a pack declares chapters of its own anywhere. */
export function hasAuthoredChapters(pack: ContentPack): boolean {
  return (pack.chapters?.length ?? 0) > 0;
}

/**
 * Chapters needed to cover level orders beyond the last authored one.
 *
 * Authored chapters are preferred over derived ones, so appending levels to a game that has authored
 * chapters would leave those new levels in no chapter at all: finished, with nothing to advance to.
 * This returns the size-based chapters that close that gap, sized the same way the fallback would
 * size them, and returns `[]` for a game with no authored chapters or nothing left to cover.
 *
 * The caller owns the finale flag: an existing finale must be moved to the last appended chapter,
 * because two finales in one game are invalid.
 */
export function chaptersCoveringBeyond(
  pack: ContentPack,
  gameId: string,
  finalOrder: number,
  size: number = DEFAULT_CHAPTER_SIZE,
): ChapterDefinition[] {
  const authored = authoredChaptersForGame(pack, gameId);
  if (authored.length === 0 || finalOrder < 1) return [];

  const coveredTo = Math.max(...authored.map((chapter) => chapter.toLevel));
  if (finalOrder <= coveredTo) return [];

  const appended: ChapterDefinition[] = [];
  let from = coveredTo + 1;
  let index = authored.length;
  while (from <= finalOrder) {
    const to = Math.min(from + size - 1, finalOrder);
    index += 1;
    appended.push({
      id: `${gameId}-chapter-${index}`,
      gameId,
      order: index,
      title: `Chapter ${index}`,
      fromLevel: from,
      toLevel: to,
    });
    from = to + 1;
  }
  return appended;
}
