export { achievementsEarned } from '@/progression/achievements';
export { applyAdventureCompletion, hasCompletedAdventure } from '@/progression/adventures';
export { applyQuestCompletion, hasCompletedQuest } from '@/progression/quests';
export { applyTeachCompletion, hasTaughtPromptSet } from '@/progression/teach';
export {
  applySessionOutcome,
  hasProcessedSession,
  markLevelStarted,
  markRewardUnlock,
  MAX_PROCESSED_SESSIONS,
  MAX_SESSION_LOG,
  outcomeFromResult,
  starsForAccuracy,
  xpForOutcome,
} from '@/progression/rules';
export {
  findLevel,
  FREE_LEVEL_LIMIT,
  hasRewardedUnlock,
  inProgressLevelIds,
  isGameComplete,
  isPlayableAccess,
  levelAccess,
  levelHasBeenPlayed,
  levelIsAccessible,
  levelIsInProgress,
  levelPlays,
  levelsForGame,
  nextPlayableLevel,
  recommendedLevel,
  totalLevelCount,
  unlockedLevelCount,
  type LevelAccess,
  type RecommendedLevel,
} from '@/progression/levelGate';
export {
  gameResources,
  previewStars,
  rewardValue,
  worldResources,
  type WorldResources,
} from '@/progression/resources';
export {
  emptyProgression,
  hasPlayedGame,
  normaliseProgression,
  totalPlays,
  type PrGameProgress,
  type PrLevelProgress,
  type PrSession,
  type PrSkillPractice,
  type ProgressionState,
  type SessionOutcome,
} from '@/progression/types';
export { levelIsUnlocked } from '@/progression/unlocks';
