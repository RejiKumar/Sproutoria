import type { ContentPack } from '@/data/model/content';
import type { ProgressionState } from '@/progression/types';

export interface Recommendation {
  key: string;
  title: string;
  detail: string;
}

export function recommendationsFor(
  pack: ContentPack,
  progress: ProgressionState,
): Recommendation[] {
  const allGamesPlayed = pack.games.every((game) => (progress.games[game.id]?.plays ?? 0) > 0);
  const allSkillsPracticed = pack.skills.every(
    (skill) => (progress.skills[skill.id]?.plays ?? 0) > 0,
  );
  const allLevelsCompleted = pack.levels.every(
    (level) => (progress.games[level.gameId]?.levels[level.id]?.plays ?? 0) > 0,
  );
  if (allGamesPlayed && allSkillsPracticed && allLevelsCompleted) {
    return [];
  }

  const recommendations: Recommendation[] = [];

  const firstUnplayed = pack.games.find((game) => (progress.games[game.id]?.plays ?? 0) === 0);
  if (firstUnplayed) {
    recommendations.push({
      key: `try-${firstUnplayed.id}`,
      title: `Try ${firstUnplayed.name}`,
      detail: `${firstUnplayed.name} hasn't been played yet.`,
    });
  }

  const practiced = pack.skills
    .map((skill) => ({ skill, plays: progress.skills[skill.id]?.plays ?? 0 }))
    .filter((entry) => entry.plays > 0);
  const leastPracticed = practiced.reduce<(typeof practiced)[number] | null>(
    (least, entry) => (least === null || entry.plays < least.plays ? entry : least),
    null,
  );
  if (leastPracticed) {
    recommendations.push({
      key: `practice-${leastPracticed.skill.id}`,
      title: `Practice ${leastPracticed.skill.name}`,
      detail: `${leastPracticed.skill.name} has the least practice so far.`,
    });
  }

  for (const game of pack.games) {
    if ((progress.games[game.id]?.plays ?? 0) === 0) {
      continue;
    }
    const next = pack.levels
      .filter((level) => level.gameId === game.id)
      .sort((a, b) => a.order - b.order)
      .find((level) => (progress.games[game.id]?.levels[level.id]?.plays ?? 0) === 0);
    if (next) {
      recommendations.push({
        key: `next-${game.id}`,
        title: `Keep going with ${game.name}`,
        detail: `Next up is level ${next.order} of ${game.name}.`,
      });
    }
  }

  const seen = new Set<string>();
  const capped: Recommendation[] = [];
  for (const recommendation of recommendations) {
    if (seen.has(recommendation.key)) {
      continue;
    }
    seen.add(recommendation.key);
    capped.push(recommendation);
    if (capped.length === 3) {
      break;
    }
  }
  return capped;
}
