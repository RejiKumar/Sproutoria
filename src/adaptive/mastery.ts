import type { ContentPack, LevelDefinition } from '@/data/model/content';
import type { ProgressionState } from '@/progression/types';

import { MASTERY_ACCURACY, MASTERY_PLAYS } from '@/adaptive/rules';

/**
 * Deterministic learning engine — skill mastery.
 *
 * The rules here are pure functions over the validated pack and the child's progression. There is no
 * model, no randomness, and no stored mastery state: the same (pack, progression) always produces
 * the same result, and every result carries `reasons` so a parent can see exactly which evidence it
 * was judged on. The thresholds are the shared constants from `@/adaptive/rules`, pooled over a
 * level set: a set of N levels is mastered only after at least `MASTERY_PLAYS * N` plays at or above
 * `MASTERY_ACCURACY` accuracy, so growing the set grows the evidence required.
 */

export interface SubskillMastery {
  name: string;
  /** Levels in the pool this sub-skill actually covers. */
  levelCount: number;
  plays: number;
  weightedAccuracy: number;
  mastered: boolean;
}

export interface SkillMasteryResult {
  skillId: string;
  name: string;
  /** Whether the skill authors `dna.subskills`; when false mastery is whole-level only. */
  authored: boolean;
  /** Per authored sub-skill. Empty when `authored` is false. */
  targeted: SubskillMastery[];
  /** Whole-skill aggregate over every level of the skill's games (tagged or not). */
  plays: number;
  weightedAccuracy: number;
  mastered: boolean;
  /** Human-readable evidence strings, so mastery is explainable without inspecting the numbers. */
  reasons: string[];
}

interface LevelAggregate {
  plays: number;
  weightedAccuracy: number;
  mastered: boolean;
}

function aggregateLevels(state: ProgressionState, levels: LevelDefinition[]): LevelAggregate {
  let plays = 0;
  let weighted = 0;
  for (const level of levels) {
    const progress = state.games[level.gameId]?.levels[level.id];
    const levelPlays = progress?.plays ?? 0;
    plays += levelPlays;
    weighted += (progress?.bestAccuracy ?? 0) * levelPlays;
  }
  const weightedAccuracy = plays > 0 ? weighted / plays : 0;
  return {
    plays,
    weightedAccuracy,
    mastered: plays >= MASTERY_PLAYS * levels.length && weightedAccuracy >= MASTERY_ACCURACY,
  };
}

function percent(accuracy: number): string {
  return `${Math.round(accuracy * 100)}%`;
}

export function skillMastery(
  pack: ContentPack,
  state: ProgressionState,
  skillId: string,
): SkillMasteryResult {
  const skill = pack.skills.find((candidate) => candidate.id === skillId);
  if (!skill) {
    return {
      skillId,
      name: skillId,
      authored: false,
      targeted: [],
      plays: 0,
      weightedAccuracy: 0,
      mastered: false,
      reasons: [`No authored skill matches ${skillId}.`],
    };
  }

  const gameIds = new Set(
    pack.games.filter((game) => game.skillIds.includes(skillId)).map((game) => game.id),
  );
  const levels = pack.levels.filter((level) => gameIds.has(level.gameId));
  const whole = aggregateLevels(state, levels);

  const authored = (skill.dna?.subskills?.length ?? 0) > 0;
  const targeted = authored
    ? (skill.dna?.subskills ?? []).map((name) => {
        const pool = levels.filter((level) => level.subskill === name);
        // A sub-skill with no levels yet cannot be mastered: there is no evidence either way, and
        // claiming mastery of something never practised would be worse than reporting it unproven.
        if (pool.length === 0) {
          return {
            name,
            levelCount: 0,
            plays: 0,
            weightedAccuracy: 0,
            mastered: false,
          };
        }
        const aggregate = aggregateLevels(state, pool);
        return {
          name,
          levelCount: pool.length,
          plays: aggregate.plays,
          weightedAccuracy: aggregate.weightedAccuracy,
          mastered: aggregate.mastered,
        };
      })
    : [];

  const mastered = authored
    ? targeted.every((sub) => sub.mastered) && whole.mastered
    : whole.mastered;

  const reasons = [
    `Practised ${skill.name} across ${levels.length} levels ${whole.plays} times with ${percent(whole.weightedAccuracy)} accuracy.`,
  ];
  if (authored) {
    for (const sub of targeted) {
      reasons.push(
        sub.levelCount === 0
          ? `The sub-skill "${sub.name}" has no levels of its own yet.`
          : `"${sub.name}" was practised ${sub.plays} times across ${sub.levelCount} levels with ${percent(sub.weightedAccuracy)} accuracy — ${sub.mastered ? 'mastered' : 'still growing'}.`,
      );
    }
  } else {
    reasons.push(
      `${skill.name} authors no sub-skills, so mastery is judged on its whole-level outcomes.`,
    );
  }

  return {
    skillId,
    name: skill.name,
    authored,
    targeted,
    plays: whole.plays,
    weightedAccuracy: whole.weightedAccuracy,
    mastered,
    reasons,
  };
}
