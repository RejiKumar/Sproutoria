import type { ContentPack } from '@/data/model/content';
import { totalPlays } from '@/progression';
import type { ProgressionState, PrSession } from '@/progression/types';

export interface ChildIdentity {
  childId: string;
  nickname: string;
  avatarId: string;
  ageBand: string;
}

export interface SkillSummary {
  skillId: string;
  name: string;
  plays: number;
  accuracy: number;
}

export interface GameSummary {
  gameId: string;
  name: string;
  plays: number;
  bestStars: number;
  completedLevels: number;
  totalLevels: number;
  xpEarned: number;
}

export interface ChildSummary extends ChildIdentity {
  totalXp: number;
  totalStars: number;
  sessions: number;
  plays: number;
  skills: SkillSummary[];
  games: GameSummary[];
  recentSessions: PrSession[];
  updatedAt: number | null;
}

export function skillsPracticed(pack: ContentPack, progress: ProgressionState): SkillSummary[] {
  return pack.skills
    .map((skill) => {
      const practice = progress.skills[skill.id];
      return {
        skillId: skill.id,
        name: skill.name,
        plays: practice?.plays ?? 0,
        accuracy: practice && practice.total > 0 ? practice.correct / practice.total : 0,
      };
    })
    .filter((entry) => entry.plays > 0)
    .sort((a, b) => b.plays - a.plays);
}

export function gamesCompleted(pack: ContentPack, progress: ProgressionState): GameSummary[] {
  return pack.games.map((game) => {
    const gameProgress = progress.games[game.id];
    const levels = pack.levels.filter((level) => level.gameId === game.id);
    const completedLevels = levels.filter(
      (level) => (gameProgress?.levels[level.id]?.plays ?? 0) >= 1,
    ).length;
    const bestStars = Math.max(
      0,
      ...levels.map((level) => gameProgress?.levels[level.id]?.bestStars ?? 0),
    );
    return {
      gameId: game.id,
      name: game.name,
      plays: gameProgress?.plays ?? 0,
      bestStars,
      completedLevels,
      totalLevels: levels.length,
      xpEarned: gameProgress?.xpEarned ?? 0,
    };
  });
}

export function childSummary(
  pack: ContentPack,
  identity: ChildIdentity,
  progress: ProgressionState,
): ChildSummary {
  return {
    ...identity,
    totalXp: progress.totalXp,
    totalStars: progress.totalStars,
    sessions: progress.sessions.length,
    plays: totalPlays(progress),
    skills: skillsPracticed(pack, progress),
    games: gamesCompleted(pack, progress),
    recentSessions: [...progress.sessions].reverse().slice(0, 5),
    updatedAt: progress.updatedAt,
  };
}
