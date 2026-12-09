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

/**
 * A skill's authored learning DNA: the named sub-skills its levels practise and the canonical
 * mistake patterns its content can demonstrate. Both are optional and purely descriptive — mastery
 * and review decisions are deterministic code over this content, never a model. When a skill omits
 * `dna`, mastery falls back to the whole-level outcomes of its games.
 */
export interface SkillDna {
  /** Named sub-skills. A level opts into one via `LevelDefinition.subskill`. */
  subskills?: string[];
  /**
   * The canonical mistake patterns this skill's content can demonstrate. A question opts into one or
   * more via `QuestionDefinition.misconceptionTags`, which targeted review uses to select recovery
   * content for tags a child has actually demonstrated.
   */
  misconceptionTags?: string[];
}

export interface SkillDefinition {
  id: string;
  key: SkillKey;
  name: string;
  /** Optional authored learning DNA. Omitted skills fall back to whole-level outcomes. */
  dna?: SkillDna;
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

/**
 * A place in the living world. A location is bound to a **skill**, not to a game: the same skill is
 * practised through several games, and all of them develop the same place. That binding is the reason
 * a child's learning visibly grows a location rather than unlocking a list entry.
 */
export interface LocationDefinition {
  id: string;
  name: string;
  /** The skill developed here. Resolves against `skills[].id`. */
  skillId: string;
  description?: string;
  /** Emoji fallback used when no asset resolves. */
  emblem?: string;
  assetId?: string;
  /** Authored presentation order. Ties break on id so ordering is always total. */
  order?: number;
}

/**
 * A named, contiguous run of a game's levels, identified by level **order** rather than by a nested
 * list of level ids. Keeping membership as an order range means the level list stays the single
 * source of truth: a level cannot belong to two chapters, and extending levels never requires
 * rewriting chapter membership.
 */
export interface ChapterDefinition {
  id: string;
  gameId: string;
  /** 1-based position of this chapter within its game. */
  order: number;
  title: string;
  /** Inclusive first level order in this chapter. */
  fromLevel: number;
  /** Inclusive last level order in this chapter. */
  toLevel: number;
  /** Marks the chapter's concluding challenge. At most one per game. */
  isFinale?: boolean;
  description?: string;
}

/**
 * One challenge inside an adventure. A stage **references** a game and a level and embeds no
 * questions of its own: every question still comes from the validated pack, which is what keeps the
 * level spine the single source of truth and stops an adventure from drifting out of sync with the
 * levels a child has actually unlocked.
 */
export interface AdventureStageDefinition {
  id: string;
  /** Resolves against `games[].id`. The stage plays this game's mechanics unchanged. */
  gameId: string;
  /** Resolves against `levels[].id`, and must belong to `gameId`. */
  levelId: string;
  /** One-line framing shown before the stage's first question. */
  title: string;
  /** Optional narration between stages. */
  narrative?: string;
  /**
   * When true, this stage plays whatever level `recommendLevel` currently suggests instead of
   * `levelId`. The authored level must still resolve; it is the fallback when nothing is recommended.
   */
  useRecommendedLevel?: boolean;
}

/**
 * A cross-skill narrative: an ordered run of challenge stages with a declared payoff. It adds a
 * sequence around the existing `Skill -> Game -> Level -> Question` spine without restructuring it.
 */
export interface AdventureDefinition {
  id: string;
  title: string;
  /** Framing shown on the adventure's entry point. */
  framing: string;
  /** Stages in the order they are attempted. At least one. */
  stages: AdventureStageDefinition[];
  /** Rewards granted once the finale completes, by authored id. */
  rewardIds: string[];
  /** The world place whose state this adventure's completion changes. */
  locationId: string;
  /** Authored presentation order. Ties break on id so ordering is always total. */
  order?: number;
}

/**
 * A real-world quest: a task the child completes outside the app. Rewards are never granted to the
 * child directly — a quest is recorded done, then a parent confirms it, and only that confirmation
 * credits the quest's rewards (exactly once). `scope` decides who can start it: `child` quests are
 * visible to the child right away, while `family` quests are proposed by a parent and completed by
 * the child together with them.
 */
export interface QuestDefinition {
  id: string;
  /** Short title shown in the quest list. */
  title: string;
  /** The real-world task described in words a child and parent both understand. */
  task: string;
  /** Rewards credited on parent confirmation, by authored id. */
  rewardIds: string[];
  /** Who starts the quest. Defaults to `child` when omitted. */
  scope?: 'child' | 'family';
}

export interface LevelDefinition {
  id: string;
  gameId: string;
  order: number;
  questionIds: string[];
  rewardIds?: string[];
  /** Optional authored difficulty tier. Omitted means "use the default". */
  difficulty?: number;
  /**
   * The named sub-skill this level practises, resolving against one of the level's game's primary
   * skill's `dna.subskills`. Omitted levels feed whole-level mastery only.
   */
  subskill?: string;
}

export const QUESTION_ANIMATION_KINDS = ['pop-in', 'fly-away', 'pulse-sequence', 'bounce'] as const;
export type QuestionAnimationKind = (typeof QUESTION_ANIMATION_KINDS)[number];

/** Largest group an animation may show; the stage cannot draw more legibly on a phone. */
export const MAX_ANIMATION_ITEMS = 12;

/**
 * A short looping scene shown above a question. It is data, not code: authored (or AI-drafted and
 * validated) content picks a template and its parameters; the app owns every animation.
 */
export interface QuestionAnimation {
  /** pop-in: `count` items appear one by one. fly-away: `count` items, `away` of them leave. */
  kind: QuestionAnimationKind;
  emoji: string;
  count?: number;
  away?: number;
  /** pulse-sequence: items that light up in this order. */
  sequence?: string[];
}

export interface QuestionVisualDefinition {
  /** A looping animated scene (counting, taking away, patterns). */
  animation?: QuestionAnimation;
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
  /**
   * pick-many only: the correct subset of `options`. Every other option is a wrong choice the child
   * must leave out. Omitted means every option is correct (the original, distractor-free form).
   */
  answers?: string[];
  visual?: QuestionVisualDefinition;
  /** Short parent/player hint revealed on demand to help solve the question. */
  hint?: string;
  /**
   * Short, child-facing explanation of the reasoning behind the correct answer, shown on the same
   * screen after a correct answer and dismissible. Authored content only — never generated at
   * runtime.
   */
  explanation?: string;
  /**
   * Mistake patterns this question can demonstrate. Each tag resolves against `dna.misconceptionTags`
   * of one of the question's game's skills, keeping the vocabulary canonical.
   */
  misconceptionTags?: string[];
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
  /**
   * Sproutoria world places, keyed to skills. Optional: a pack written before this change omits the
   * collection and behaves exactly as before, and every consumer has a defined fallback for its
   * absence. Omitting it is a supported pack, not a broken one.
   */
  locations?: LocationDefinition[];
  /** Level groupings. Optional, and consumed as a grouping view over `levels`, never as a nesting. */
  chapters?: ChapterDefinition[];
  /**
   * Cross-skill adventures. Optional for the same reason as `locations` and `chapters`: a pack
   * written before this change omits the collection and behaves exactly as before, while a pack that
   * declares one badly is rejected rather than silently ignored.
   */
  adventures?: AdventureDefinition[];
  /**
   * Real-world quests. Optional and consumed only as an authored, parent-confirmed list: a quest is
   * never initiated by code and its rewards are granted solely by a parent's confirmation.
   */
  quests?: QuestDefinition[];
}
