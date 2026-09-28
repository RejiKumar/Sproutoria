import {
  SUPPORTED_SCHEMA_VERSION,
  type AssetDefinition,
  type CharacterDefinition,
  type ContentPackMeta,
  type GameDefinition,
  type LevelDefinition,
  type QuestionDefinition,
  type RewardDefinition,
  type SkillDefinition,
  type WorldDefinition,
  type WorldItemDefinition,
} from '@/data/model/content';

export interface ContentPackError {
  path: string;
  message: string;
}

export type ContentPackValidationResult =
  { ok: true; errors: [] } | { ok: false; errors: ContentPackError[] };

type RecordWithUnknown = Record<string, unknown>;

function isRecord(value: unknown): value is RecordWithUnknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIdEntityList(value: unknown): boolean {
  return (
    Array.isArray(value) && value.every((entry) => isRecord(entry) && typeof entry.id === 'string')
  );
}

function hasAll(members: string[], universe: Set<string>): boolean {
  return members.every((member) => universe.has(member));
}

export function validateContentPack(pack: unknown): ContentPackValidationResult {
  const errors: ContentPackError[] = [];

  if (!isRecord(pack)) {
    return { ok: false, errors: [{ path: 'pack', message: 'Content pack must be an object.' }] };
  }

  const meta = pack.meta;
  if (!isRecord(meta)) {
    errors.push({ path: 'meta', message: 'Content pack requires a meta object.' });
  } else {
    const metaRecord = meta as RecordWithUnknown;
    if ((metaRecord as Partial<ContentPackMeta>).schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
      errors.push({
        path: 'meta.schemaVersion',
        message: `Unsupported schema version; expected ${SUPPORTED_SCHEMA_VERSION}.`,
      });
    }
    if (typeof metaRecord.version !== 'string' || metaRecord.version.length === 0) {
      errors.push({ path: 'meta.version', message: 'meta.version must be a non-empty string.' });
    }
    if (typeof metaRecord.packName !== 'string' || metaRecord.packName.length === 0) {
      errors.push({ path: 'meta.packName', message: 'meta.packName must be a non-empty string.' });
    }
    if (typeof metaRecord.locale !== 'string' || metaRecord.locale.length === 0) {
      errors.push({ path: 'meta.locale', message: 'meta.locale must be a non-empty string.' });
    }
  }

  const ids = new Set<string>();
  const sections: [string, unknown][] = [
    ['skills', pack.skills],
    ['worlds', pack.worlds],
    ['games', pack.games],
    ['levels', pack.levels],
    ['questions', pack.questions],
    ['rewards', pack.rewards],
    ['characters', pack.characters],
    ['items', pack.items],
    ['achievements', pack.achievements],
    ['assets', pack.assets],
  ];

  for (const [section, entries] of sections) {
    if (!isIdEntityList(entries)) {
      errors.push({
        path: section,
        message: `${section} must be an array of entities with string ids.`,
      });
      continue;
    }
    for (const entry of entries as RecordWithUnknown[]) {
      const id = entry.id as string;
      if (ids.has(id)) {
        errors.push({ path: `${section}.${id}`, message: `Duplicate id in ${section}: ${id}.` });
      }
      ids.add(id);
    }
  }

  const skillIds = new Set(
    (pack.skills as Omit<SkillDefinition, 'key' | 'name'>[] | undefined)?.map((s) => s.id) ?? [],
  );
  const gameIds = new Set(
    (pack.games as Partial<GameDefinition>[] | undefined)?.map((g) => g.id as string) ?? [],
  );
  const levelIds = new Set(
    (pack.levels as Partial<LevelDefinition>[] | undefined)?.map((l) => l.id as string) ?? [],
  );
  const questionIds = new Set(
    (pack.questions as Partial<QuestionDefinition>[] | undefined)?.map((q) => q.id as string) ?? [],
  );
  const assetIds = new Set(
    (pack.assets as Partial<AssetDefinition>[] | undefined)?.map((a) => a.id as string) ?? [],
  );
  const worldIds = new Set(
    (pack.worlds as Partial<WorldDefinition>[] | undefined)?.map((w) => w.id as string) ?? [],
  );
  const rewardIds = new Set(
    (pack.rewards as Partial<RewardDefinition>[] | undefined)?.map((r) => r.id as string) ?? [],
  );

  if (Array.isArray(pack.games)) {
    for (const game of pack.games as Partial<GameDefinition>[]) {
      if (Array.isArray(game.skillIds) && !hasAll(game.skillIds, skillIds)) {
        errors.push({
          path: `games.${String(game.id)}.skillIds`,
          message: `Game ${String(game.id)} references an unknown skill.`,
        });
      }
      if (game.premium !== undefined && typeof game.premium !== 'boolean') {
        errors.push({
          path: `games.${String(game.id)}.premium`,
          message: `Game ${String(game.id)} premium flag must be a boolean when present.`,
        });
      }
    }
  }

  if (Array.isArray(pack.characters)) {
    for (const character of pack.characters as Partial<CharacterDefinition>[]) {
      if (character.premium !== undefined && typeof character.premium !== 'boolean') {
        errors.push({
          path: `characters.${String(character.id)}.premium`,
          message: `Character ${String(character.id)} premium flag must be a boolean when present.`,
        });
      }
    }
  }

  if (Array.isArray(pack.levels)) {
    for (const level of pack.levels as Partial<LevelDefinition>[]) {
      const levelId = String(level.id);
      if (level.gameId !== undefined && !gameIds.has(level.gameId)) {
        errors.push({
          path: `levels.${levelId}.gameId`,
          message: `Level ${levelId} references an unknown game.`,
        });
      }
      if (Array.isArray(level.questionIds)) {
        for (const questionId of level.questionIds) {
          if (!questionIds.has(questionId)) {
            errors.push({
              path: `levels.${levelId}.questionIds`,
              message: `Level ${levelId} references an unknown question ${questionId}.`,
            });
          }
        }
      }
      if (Array.isArray(level.rewardIds)) {
        for (const rewardId of level.rewardIds) {
          if (!rewardIds.has(rewardId)) {
            errors.push({
              path: `levels.${levelId}.rewardIds`,
              message: `Level ${levelId} references an unknown reward ${rewardId}.`,
            });
          }
        }
      }
      if (
        level.difficulty !== undefined &&
        (!Number.isInteger(level.difficulty) || level.difficulty < 0)
      ) {
        errors.push({
          path: `levels.${levelId}.difficulty`,
          message: `Level ${levelId} difficulty must be a non-negative integer when present.`,
        });
      }
    }
  }

  if (Array.isArray(pack.rewards)) {
    for (const reward of pack.rewards as Partial<RewardDefinition>[]) {
      const rewardId = String(reward.id);
      if (reward.value !== undefined && (!Number.isInteger(reward.value) || reward.value < 0)) {
        errors.push({
          path: `rewards.${rewardId}.value`,
          message: `Reward ${rewardId} value must be a non-negative integer when present.`,
        });
      }
    }
  }

  if (Array.isArray(pack.questions)) {
    for (const question of pack.questions as Partial<QuestionDefinition>[]) {
      const questionId = String(question.id);
      if (question.gameId !== undefined && !gameIds.has(question.gameId)) {
        errors.push({
          path: `questions.${questionId}.gameId`,
          message: `Question ${questionId} references an unknown game.`,
        });
      }
      if (question.levelId !== undefined && !levelIds.has(question.levelId)) {
        errors.push({
          path: `questions.${questionId}.levelId`,
          message: `Question ${questionId} references an unknown level.`,
        });
      }
      if (question.kind === 'pick-one' && !Array.isArray(question.options)) {
        errors.push({
          path: `questions.${questionId}.options`,
          message: `Pick-one question ${questionId} requires at least two options.`,
        });
      }
      if (
        question.hint !== undefined &&
        (typeof question.hint !== 'string' || question.hint.trim().length === 0)
      ) {
        errors.push({
          path: `questions.${questionId}.hint`,
          message: `Question ${questionId} hint must be a non-empty string when present.`,
        });
      }
      const visual = (question as RecordWithUnknown).visual;
      if (visual !== undefined) {
        if (typeof visual !== 'object' || visual === null || Array.isArray(visual)) {
          errors.push({
            path: `questions.${questionId}.visual`,
            message: `Question ${questionId} visual must be an object when present.`,
          });
        } else {
          const visualRecord = visual as RecordWithUnknown;
          if (
            visualRecord.assetId !== undefined &&
            (typeof visualRecord.assetId !== 'string' || !assetIds.has(visualRecord.assetId))
          ) {
            errors.push({
              path: `questions.${questionId}.visual.assetId`,
              message: `Question ${questionId} references an unknown asset ${String(visualRecord.assetId)}.`,
            });
          }
          if (visualRecord.emoji !== undefined && typeof visualRecord.emoji !== 'string') {
            errors.push({
              path: `questions.${questionId}.visual.emoji`,
              message: `Question ${questionId} visual emoji must be a string when present.`,
            });
          }
        }
      }
    }
  }

  if (Array.isArray(pack.items)) {
    for (const item of pack.items as Partial<WorldItemDefinition>[]) {
      const itemId = String(item.id);
      if (item.worldId !== undefined && !worldIds.has(item.worldId)) {
        errors.push({
          path: `items.${itemId}.worldId`,
          message: `Item ${itemId} references an unknown world.`,
        });
      }
      if (item.unlockRewardId !== undefined && !rewardIds.has(item.unlockRewardId)) {
        errors.push({
          path: `items.${itemId}.unlockRewardId`,
          message: `Item ${itemId} references an unknown reward ${item.unlockRewardId}.`,
        });
      }
      if (item.zone !== undefined && (typeof item.zone !== 'string' || item.zone.length === 0)) {
        errors.push({
          path: `items.${itemId}.zone`,
          message: `Item ${itemId} zone must be a non-empty string when present.`,
        });
      }
      if (
        item.emblem !== undefined &&
        (typeof item.emblem !== 'string' || item.emblem.length === 0)
      ) {
        errors.push({
          path: `items.${itemId}.emblem`,
          message: `Item ${itemId} emblem must be a non-empty string when present.`,
        });
      }
    }
  }

  if (Array.isArray(pack.assets)) {
    for (const asset of pack.assets as Partial<AssetDefinition>[]) {
      if (typeof asset.path !== 'string' || asset.path.length === 0) {
        errors.push({
          path: `assets.${String(asset.id)}.path`,
          message: `Asset ${String(asset.id)} requires a path.`,
        });
      }
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, errors: [] };
}
