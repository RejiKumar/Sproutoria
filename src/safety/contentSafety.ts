import type { ContentPack } from '@/data/model/content';

export type SafetyReason = 'banned-term' | 'url' | 'monetization';

export interface SafetyFinding {
  field: string;
  value: string;
  reason: SafetyReason;
}

export interface ContentSafetyReview {
  ok: boolean;
  findings: SafetyFinding[];
}

const BANNED_TERMS = [
  'blood',
  'kill',
  'weapon',
  'gamble',
  'gambling',
  'cigarette',
  'alcohol',
  'drug',
  'porn',
] as const;

const MONETIZATION_TERMS = [
  'buy',
  'subscribe',
  'subscription',
  'price',
  'purchase',
  'payment',
  'ads',
  'advertisement',
  'promo',
  'discount',
  'sale',
] as const;

const URL_PATTERN = /(https?:\/\/|www\.)/i;

function boundaryPattern(terms: readonly string[]): RegExp {
  return new RegExp(`\\b(?:${terms.join('|')})\\b`, 'i');
}

const BANNED_PATTERN = boundaryPattern(BANNED_TERMS);
const MONETIZATION_PATTERN = boundaryPattern(MONETIZATION_TERMS);

function scanText(findings: SafetyFinding[], field: string, value: string): void {
  if (BANNED_PATTERN.test(value)) {
    findings.push({ field, value, reason: 'banned-term' });
  }
  if (URL_PATTERN.test(value)) {
    findings.push({ field, value, reason: 'url' });
  }
  if (MONETIZATION_PATTERN.test(value)) {
    findings.push({ field, value, reason: 'monetization' });
  }
}

export function reviewContentForChildSafety(pack: ContentPack): ContentSafetyReview {
  const findings: SafetyFinding[] = [];

  for (const skill of pack.skills ?? []) {
    scanText(findings, `skills.${skill.id}.name`, skill.name);
  }
  for (const world of pack.worlds ?? []) {
    scanText(findings, `worlds.${world.id}.name`, world.name);
  }
  for (const game of pack.games ?? []) {
    scanText(findings, `games.${game.id}.name`, game.name);
  }
  for (const character of pack.characters ?? []) {
    scanText(findings, `characters.${character.id}.name`, character.name);
  }
  for (const item of pack.items ?? []) {
    scanText(findings, `items.${item.id}.name`, item.name);
  }
  for (const reward of pack.rewards ?? []) {
    scanText(findings, `rewards.${reward.id}.name`, reward.name);
  }
  for (const question of pack.questions ?? []) {
    scanText(findings, `questions.${question.id}.prompt`, question.prompt);
    (question.options ?? []).forEach((option, index) => {
      scanText(findings, `questions.${question.id}.options[${index}]`, option);
    });
  }

  return { ok: findings.length === 0, findings };
}
