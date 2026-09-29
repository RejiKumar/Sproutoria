import type { ContentPack } from '@/data/model/content';
import type { SessionResult } from '@/game/types';

/**
 * Misconception tags a completed session actually demonstrated, in first-seen order, de-duplicated.
 *
 * A tag is "demonstrated" only when the child answered a question that carries that tag incorrectly.
 * Because the pack validator rejects any tag that is not part of a skill's canonical DNA, every tag
 * this function can produce is already a legitimate member of `demonstratedMisconceptionTags` — the
 * learning engine can never invent vocabulary here. The order follows the attempt order, and
 * repeated demonstrations of the same tag collapse so the store's append is idempotent by content.
 */
export function demonstratedMisconceptionsFromResult(
  pack: ContentPack,
  result: SessionResult,
): string[] {
  const byId = new Map(pack.questions.map((question) => [question.id, question]));
  const tags: string[] = [];
  for (const attempt of result.attempts) {
    if (attempt.correct) {
      continue;
    }
    const tagsForAttempt = byId.get(attempt.questionId)?.misconceptionTags ?? [];
    for (const tag of tagsForAttempt) {
      if (!tags.includes(tag)) {
        tags.push(tag);
      }
    }
  }
  return tags;
}
