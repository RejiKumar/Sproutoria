export interface PrLevelProgress {
  plays: number;
  bestScore: number;
  bestAccuracy: number;
  bestStars: number;
  lastCompletedAt: number | null;
}

export interface PrGameProgress {
  plays: number;
  xpEarned: number;
  starsEarned: number;
  levels: Record<string, PrLevelProgress>;
  lastPlayedAt: number | null;
}

export interface PrSkillPractice {
  plays: number;
  correct: number;
  total: number;
}

export interface PrSession {
  gameId: string;
  gameName: string;
  stars: number;
  xp: number;
  completedAt: number;
  /** Stable session id; the idempotency key that makes the award apply exactly once. */
  sessionId: string;
}

export interface ProgressionState {
  version: 1;
  totalXp: number;
  totalStars: number;
  games: Record<string, PrGameProgress>;
  collectedRewardIds: string[];
  achievedKeys: string[];
  skills: Record<string, PrSkillPractice>;
  sessions: PrSession[];
  updatedAt: number | null;
  /**
   * Level ids unlocked through the reward provider. Levels beyond `FREE_LEVEL_LIMIT` are gated
   * until their own id appears here, so one rewarded view never opens future levels.
   */
  rewardedUnlocks: string[];
  /**
   * Session ids already awarded, most recent last, bounded to `MAX_PROCESSED_SESSIONS`. Replaying
   * the same completed session (re-render, navigation, restart, offline sync retry) is a no-op.
   */
  completedSessionIds: string[];
  /**
   * Level ids the child has started but not yet completed, so `levelAccess` can report
   * `in-progress` without a screen inferring it. Cleared by `applySessionOutcome`, so an id here
   * always means "open, not finished". A level that was already played stays playable whether or not
   * it is listed, which is why this is an enhancement and never a gate.
   */
  startedLevelIds: string[];
  /**
   * Adventure ids completed, most recent last. A completed adventure is a real, durable decision a
   * child earned; losing it on restart would re-offer the adventure's rewards as if they had never
   * been given. It is the idempotency key for `applyAdventureCompletion`.
   */
  completedAdventureIds: string[];
  /**
   * Misconception tags the child has actually demonstrated in completed sessions, in first-seen
   * order, de-duplicated. Tags come only from the canonical vocabulary authored in skill DNA — an
   * engine can never invent one — and `targetedReview` uses them to favour recovery content that
   * re-teaches exactly the mistake the child showed. Like every additive list here it is bounded by
   * construction: it holds at most the pack's entire canonical tag set, so it cannot grow without
   * limit and replayed sessions never double it.
   */
  demonstratedMisconceptionTags: string[];
  /**
   * Quest ids whose rewards have already been granted through the parent-confirmation path. A quest
   * completes only when a parent confirms it, so it is the same kind of durable decision as an
   * adventure completion — the grant is keyed here so a repeated confirmation can never double-award.
   */
  completedQuestIds: string[];
  /**
   * Authored Teach prompt-set ids the child has taught back, in first-seen order, de-duplicated. Only
   * completion is ever recorded — never the child's own words — and the list is bounded by the
   * authored prompt sets, so it cannot grow without limit.
   */
  taughtPromptIds: string[];
}

export interface SessionOutcome {
  gameId: string;
  levelId: string;
  levelOrder: number;
  score: number;
  accuracy: number;
  correct: number;
  total: number;
  rewardedIds: string[];
  completedAt: number;
  /** Stable id of the play session; the key that makes the award idempotent. */
  sessionId: string;
}

export function emptyProgression(): ProgressionState {
  return {
    version: 1,
    totalXp: 0,
    totalStars: 0,
    games: {},
    collectedRewardIds: [],
    achievedKeys: [],
    skills: {},
    sessions: [],
    updatedAt: null,
    rewardedUnlocks: [],
    completedSessionIds: [],
    startedLevelIds: [],
    completedAdventureIds: [],
    demonstratedMisconceptionTags: [],
    completedQuestIds: [],
    taughtPromptIds: [],
  };
}

/**
 * Normalises a persisted blob that may predate `rewardedUnlocks` / `completedSessionIds` /
 * `startedLevelIds`, or that came back with them missing or malformed. Totals and every other field
 * are preserved as-is; only the additive arrays are repaired, so an older row hydrates instead of
 * crashing.
 */
export function normaliseProgression(raw: unknown): ProgressionState {
  const base = emptyProgression();
  if (typeof raw !== 'object' || raw === null) {
    return base;
  }
  const value = raw as Partial<ProgressionState>;
  const stringArray = (input: unknown): string[] =>
    Array.isArray(input) ? input.filter((entry): entry is string => typeof entry === 'string') : [];

  return {
    ...base,
    ...value,
    version: 1,
    totalXp: typeof value.totalXp === 'number' ? value.totalXp : base.totalXp,
    totalStars: typeof value.totalStars === 'number' ? value.totalStars : base.totalStars,
    games: value.games && typeof value.games === 'object' ? value.games : base.games,
    collectedRewardIds: stringArray(value.collectedRewardIds),
    achievedKeys: stringArray(value.achievedKeys),
    skills: value.skills && typeof value.skills === 'object' ? value.skills : base.skills,
    sessions: Array.isArray(value.sessions) ? value.sessions : base.sessions,
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : null,
    rewardedUnlocks: stringArray(value.rewardedUnlocks),
    completedSessionIds: stringArray(value.completedSessionIds),
    startedLevelIds: stringArray(value.startedLevelIds),
    completedAdventureIds: stringArray(value.completedAdventureIds),
    demonstratedMisconceptionTags: stringArray(value.demonstratedMisconceptionTags),
    completedQuestIds: stringArray(value.completedQuestIds),
    taughtPromptIds: stringArray(value.taughtPromptIds),
  };
}

export function totalPlays(state: ProgressionState): number {
  return Object.values(state.games).reduce((total, game) => total + game.plays, 0);
}

export function hasPlayedGame(state: ProgressionState, gameId: string): boolean {
  return (state.games[gameId]?.plays ?? 0) > 0;
}
