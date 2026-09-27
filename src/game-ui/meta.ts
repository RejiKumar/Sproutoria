import type { GameKind, SkillKey } from '@/data/model/content';
import { colors } from '@/theme/colors';

const GAME_GLYPH: Record<GameKind, string> = {
  'monster-count': '🔢',
  'pattern-builder': '🧩',
  'memory-garden': '🎴',
  'word-adventure': '🔤',
  'science-lab': '🔬',
};

export const SKILL_GLYPH: Record<SkillKey, string> = {
  numeracy: '✏️',
  reading: '📖',
  logic: '🧠',
  science: '🔬',
  creativity: '🎨',
};

export const SKILL_LABEL: Record<SkillKey, string> = {
  numeracy: 'Math',
  reading: 'Reading',
  logic: 'Logic',
  science: 'Science',
  creativity: 'Creativity',
};

export const SKILL_COLOR: Record<SkillKey, string> = {
  numeracy: colors.accentSky,
  reading: colors.accentSun,
  logic: colors.accentGrape,
  science: colors.accentLeaf,
  creativity: colors.accentBerry,
};

export const SKILL_AREA: Record<SkillKey, { label: string; emoji: string }> = {
  numeracy: { label: 'Counting Market', emoji: '🏪' },
  reading: { label: 'Story Library', emoji: '📚' },
  logic: { label: 'Puzzle Bridge', emoji: '🌉' },
  science: { label: 'Discovery Lab', emoji: '🧪' },
  creativity: { label: 'Art Studio', emoji: '🎨' },
};

function skillKeyOf(skillId: string): SkillKey | null {
  return (
    (Object.keys(SKILL_COLOR) as SkillKey[]).find((key) => skillId.endsWith(`-${key}`)) ?? null
  );
}

export function gameGlyph(kind: GameKind | string): string {
  return GAME_GLYPH[kind as GameKind] ?? '🎮';
}

export function skillOf(skillIds: string[]): SkillKey {
  const found = (skillIds ?? []).map(skillKeyOf).find((key): key is SkillKey => key !== null);
  return found ?? 'logic';
}

export function skillColor(skillIds: string[]): string {
  return SKILL_COLOR[skillOf(skillIds)];
}

export function skillLabel(skillIds: string[]): string {
  return SKILL_LABEL[skillOf(skillIds)];
}

export function skillGlyph(skillIds: string[]): string {
  return SKILL_GLYPH[skillOf(skillIds)];
}

export function skillAreaLabel(skillIds: string[]): string {
  return SKILL_AREA[skillOf(skillIds)].label;
}

export function skillAreaEmoji(skillIds: string[]): string {
  return SKILL_AREA[skillOf(skillIds)].emoji;
}
