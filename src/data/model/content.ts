export const SUPPORTED_SCHEMA_VERSION = 1;

export const SKILL_KEYS = ['numeracy', 'reading', 'logic', 'science', 'creativity'] as const;
export type SkillKey = (typeof SKILL_KEYS)[number];

export const GAME_KINDS = [
  'monster-count',
  'pattern-builder',
  'memory-garden',
  'word-adventure',
  'science-lab',
] as const;
export type GameKind = (typeof GAME_KINDS)[number];

export const QUESTION_KINDS = ['pick-one', 'pick-many', 'sequence', 'match', 'open'] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export const REWARD_KINDS = ['collectible', 'badge', 'currency'] as const;
export type RewardKind = (typeof REWARD_KINDS)[number];

export const ASSET_KINDS = ['image', 'audio', 'riv'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export interface ContentPackMeta {
  schemaVersion: number;
  version: string;
  packName: string;
  locale: string;
}

export interface SkillDefinition {
  id: string;
  key: SkillKey;
  name: string;
}

export interface GameDefinition {
  id: string;
  kind: GameKind;
  name: string;
  skillIds: string[];
  premium?: boolean;
}

export interface WorldDefinition {
  id: string;
  name: string;
}

export interface LevelDefinition {
  id: string;
  gameId: string;
  order: number;
  questionIds: string[];
  rewardIds?: string[];
  /** Optional authored difficulty tier. Omitted means "use the default". */
  difficulty?: number;
}

export interface QuestionVisualDefinition {
  /** Id of an entry in the pack `assets` array to render above the prompt. */
  assetId?: string;
  /** Fallback emoji to render when no asset is available. */
  emoji?: string;
}

export interface QuestionDefinition {
  id: string;
  gameId: string;
  levelId?: string;
  order: number;
  kind: QuestionKind;
  prompt: string;
  options?: string[];
  visual?: QuestionVisualDefinition;
  /** Short parent/player hint revealed on demand to help solve the question. */
  hint?: string;
}

export interface RewardDefinition {
  id: string;
  kind: RewardKind;
  name: string;
  /**
   * How much of the resource this reward contributes. Used to compute diamonds
   * (kind `currency`) and gifts (kind `collectible`). Defaults to 1 when absent.
   */
  value?: number;
}

export interface CharacterDefinition {
  id: string;
  name: string;
  emblem: string;
  assetId?: string;
  premium?: boolean;
}

export interface WorldItemDefinition {
  id: string;
  worldId: string;
  kind: string;
  name: string;
  zone?: string;
  emblem?: string;
  unlockRewardId?: string;
  assetId?: string;
}

export interface AchievementDefinition {
  id: string;
  key: string;
  name: string;
  description?: string;
}

export interface AssetDefinition {
  id: string;
  kind: AssetKind;
  path: string;
}

export interface ContentPack {
  meta: ContentPackMeta;
  skills: SkillDefinition[];
  worlds: WorldDefinition[];
  games: GameDefinition[];
  levels: LevelDefinition[];
  questions: QuestionDefinition[];
  rewards: RewardDefinition[];
  characters: CharacterDefinition[];
  items: WorldItemDefinition[];
  achievements: AchievementDefinition[];
  assets: AssetDefinition[];
}
