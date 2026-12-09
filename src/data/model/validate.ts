import {
  MAX_ANIMATION_ITEMS,
  QUESTION_ANIMATION_KINDS,
  SUPPORTED_SCHEMA_VERSION,
  type AdventureDefinition,
  type AdventureStageDefinition,
  type AssetDefinition,
  type ChapterDefinition,
  type CharacterDefinition,
  type ContentPackMeta,
  type GameDefinition,
  type LevelDefinition,
  type LocationDefinition,
  type QuestionDefinition,
  type QuestDefinition,
  type RewardDefinition,
  type SkillDefinition,
  type WorldDefinition,
  type WorldItemDefinition,
} from '@/data/model/content';
import { reviewQuestCopy } from '@/safety/contentSafety';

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

/**
 * Validates one of a skill's `dna` word lists (`subskills` or `misconceptionTags`). Returns the list
 * of non-empty unique words that passed, so the reference checks below resolve against the same set
 * the author intended — a repeated or blank word is an error, not silently de-duplicated.
 */
function validateDnaWordList(
  skillId: string,
  field: 'subskills' | 'misconceptionTags',
  value: unknown,
  errors: ContentPackError[],
): string[] {
  const path = `skills.${skillId}.dna.${field}`;
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    errors.push({
      path,
      message: `Skill ${skillId} dna.${field} must be an array of non-empty strings when present.`,
    });
    return [];
  }
  const words: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== 'string' || entry.trim().length === 0) {
      errors.push({
        path,
        message: `Skill ${skillId} dna.${field} entries must be non-empty strings.`,
      });
      continue;
    }
    if (seen.has(entry)) {
      errors.push({
        path,
        message: `Skill ${skillId} dna.${field} repeats ${entry}.`,
      });
      continue;
    }
    seen.add(entry);
    words.push(entry);
  }
  return words;
}

/** Checks a question's optional animated scene. Exported so the authoring pipeline reuses it. */
export function validateAnimation(questionId: string, animation: unknown): ContentPackError[] {
  if (animation === undefined) return [];
  const path = `questions.${questionId}.visual.animation`;
  if (!isRecord(animation)) {
    return [{ path, message: `Question ${questionId} animation must be an object when present.` }];
  }
  const errors: ContentPackError[] = [];
  const fail = (field: string, message: string) =>
    errors.push({
      path: `${path}.${field}`,
      message: `Question ${questionId} animation ${message}`,
    });
  if (!(QUESTION_ANIMATION_KINDS as readonly unknown[]).includes(animation.kind)) {
    fail('kind', `kind must be one of ${QUESTION_ANIMATION_KINDS.join(', ')}.`);
  }
  if (typeof animation.emoji !== 'string' || animation.emoji.trim().length === 0) {
    fail('emoji', 'needs a non-empty emoji.');
  }
  const isCount = (v: unknown): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= MAX_ANIMATION_ITEMS;
  if (animation.count !== undefined && !isCount(animation.count)) {
    fail('count', `count must be a whole number from 1 to ${MAX_ANIMATION_ITEMS}.`);
  }
  if (animation.away !== undefined) {
    if (!isCount(animation.away)) {
      fail('away', `away must be a whole number from 1 to ${MAX_ANIMATION_ITEMS}.`);
    } else if (typeof animation.count === 'number' && animation.away > animation.count) {
      fail('away', 'away cannot be larger than count.');
    }
  }
  if (animation.sequence !== undefined) {
    const seq = animation.sequence;
    if (
      !Array.isArray(seq) ||
      seq.length < 2 ||
      seq.length > MAX_ANIMATION_ITEMS ||
      !seq.every((e) => typeof e === 'string' && e.trim().length > 0)
    ) {
      fail('sequence', `sequence must list 2 to ${MAX_ANIMATION_ITEMS} emoji.`);
    }
  }
  if (animation.kind === 'pulse-sequence' && animation.sequence === undefined) {
    fail('sequence', 'pulse-sequence needs a sequence.');
  }
  return errors;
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

  // `locations`, `chapters`, and `adventures` are optional, so they are only shape-checked when declared. A
  // pack that omits them is a supported pack; a pack that declares one badly must fail loudly rather than
  // have its malformed entries silently dropped, which would make the world's places quietly disappear.
  const optionalSections: [string, unknown][] = [
    ['locations', pack.locations],
    ['chapters', pack.chapters],
    ['adventures', pack.adventures],
    ['quests', pack.quests],
  ];

  for (const [section, entries] of optionalSections) {
    if (entries === undefined) {
      continue;
    }
    if (!isIdEntityList(entries)) {
      errors.push({
        path: section,
        message: `${section} must be an array of entities with string ids when present.`,
      });
      continue;
    }
    const declared = entries as RecordWithUnknown[];
    for (const entry of declared) {
      const id = entry.id as string;
      if (ids.has(id)) {
        errors.push({ path: `${section}.${id}`, message: `Duplicate id in ${section}: ${id}.` });
      }
      ids.add(id);
    }
    // A duplicate *within* the section is the same global id clash, so it is already reported above;
    // no separate check is needed and reporting it twice would only add noise.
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

  // Skill DNA is optional and descriptive; when declared it must be well formed, because a level or
  // question that references a typo'd sub-skill or misconception tag would otherwise be silently
  // unlinkable — the child's mastery would fall back and review would never target it.
  const skillDnaSubskills = new Map<string, string[]>();
  const skillDnaTags = new Map<string, string[]>();
  if (Array.isArray(pack.skills)) {
    for (const skill of pack.skills as Partial<SkillDefinition>[]) {
      const skillId = String(skill.id);
      const dna = (skill as RecordWithUnknown).dna;
      if (dna === undefined) {
        continue;
      }
      if (typeof dna !== 'object' || dna === null || Array.isArray(dna)) {
        errors.push({
          path: `skills.${skillId}.dna`,
          message: `Skill ${skillId} dna must be an object when present.`,
        });
        continue;
      }
      const dnaRecord = dna as RecordWithUnknown;
      skillDnaSubskills.set(
        skillId,
        validateDnaWordList(skillId, 'subskills', dnaRecord.subskills, errors),
      );
      skillDnaTags.set(
        skillId,
        validateDnaWordList(skillId, 'misconceptionTags', dnaRecord.misconceptionTags, errors),
      );
    }
  }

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
      if (level.subskill !== undefined) {
        if (typeof level.subskill !== 'string' || level.subskill.trim().length === 0) {
          errors.push({
            path: `levels.${levelId}.subskill`,
            message: `Level ${levelId} sub-skill must be a non-empty string when present.`,
          });
        } else if (level.gameId !== undefined) {
          const gameSkills = Array.isArray(pack.games)
            ? ((pack.games as Partial<GameDefinition>[]).find((game) => game.id === level.gameId)
                ?.skillIds ?? [])
            : [];
          const resolvable = gameSkills.some((skillId) =>
            (skillDnaSubskills.get(skillId) ?? []).includes(level.subskill as string),
          );
          if (!resolvable) {
            errors.push({
              path: `levels.${levelId}.subskill`,
              message: `Level ${levelId} declares sub-skill ${String(level.subskill)} which no skill of game ${String(level.gameId)} authors.`,
            });
          }
        }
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
          errors.push(...validateAnimation(questionId, visualRecord.animation));
          if (visualRecord.emoji !== undefined && typeof visualRecord.emoji !== 'string') {
            errors.push({
              path: `questions.${questionId}.visual.emoji`,
              message: `Question ${questionId} visual emoji must be a string when present.`,
            });
          }
        }
      }
      if (question.answers !== undefined) {
        const options = Array.isArray(question.options) ? question.options : [];
        const answers = question.answers as unknown;
        if (
          question.kind !== 'pick-many' ||
          !Array.isArray(answers) ||
          answers.length === 0 ||
          !answers.every((entry) => typeof entry === 'string' && options.includes(entry))
        ) {
          errors.push({
            path: `questions.${questionId}.answers`,
            message: `Question ${questionId} answers must be a non-empty subset of its options, and only a pick-many question may have them.`,
          });
        }
      }
      if (
        question.explanation !== undefined &&
        (typeof question.explanation !== 'string' || question.explanation.trim().length === 0)
      ) {
        errors.push({
          path: `questions.${questionId}.explanation`,
          message: `Question ${questionId} explanation must be a non-empty string when present.`,
        });
      }
      if (question.misconceptionTags !== undefined) {
        const tags = question.misconceptionTags;
        if (
          !Array.isArray(tags) ||
          !tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0)
        ) {
          errors.push({
            path: `questions.${questionId}.misconceptionTags`,
            message: `Question ${questionId} misconceptionTags must be an array of non-empty strings when present.`,
          });
        } else if (question.gameId === undefined || !gameIds.has(question.gameId)) {
          errors.push({
            path: `questions.${questionId}.misconceptionTags`,
            message: `Question ${questionId} uses misconception tags but its game cannot be resolved.`,
          });
        } else {
          const gameSkills =
            (pack.games as Partial<GameDefinition>[]).find((game) => game.id === question.gameId)
              ?.skillIds ?? [];
          const seen = new Set<string>();
          for (const tag of tags) {
            if (seen.has(tag)) {
              errors.push({
                path: `questions.${questionId}.misconceptionTags`,
                message: `Question ${questionId} repeats misconception tag ${String(tag)}.`,
              });
              continue;
            }
            seen.add(tag);
            const resolvable = gameSkills.some((skillId) =>
              (skillDnaTags.get(skillId) ?? []).includes(tag),
            );
            if (!resolvable) {
              errors.push({
                path: `questions.${questionId}.misconceptionTags`,
                message: `Question ${questionId} misconception tag ${String(tag)} is not authored by any skill of game ${String(question.gameId)}.`,
              });
            }
          }
        }
      }
    }
  }

  if (Array.isArray(pack.adventures)) {
    // An adventure is a sequence of stages that each point at real pack content. Every reference is
    // checked here rather than at play time: a stage pointing at a missing game would otherwise
    // surface as a crash or a silent skip in front of a child, half an adventure in.
    const levelById = new Map(
      (pack.levels as Partial<LevelDefinition>[] | undefined)?.map((l) => [
        l.id as string,
        l as Partial<LevelDefinition>,
      ]),
    );
    const locationIds = new Set(
      (pack.locations as Partial<LocationDefinition>[] | undefined)?.map((l) => l.id as string) ??
        [],
    );
    const stageIds = new Set<string>();

    for (const adventure of pack.adventures as Partial<AdventureDefinition>[]) {
      const adventureId = String(adventure.id);
      if (typeof adventure.title !== 'string' || adventure.title.length === 0) {
        errors.push({
          path: `adventures.${adventureId}.title`,
          message: `Adventure ${adventureId} requires a non-empty title.`,
        });
      }
      if (typeof adventure.framing !== 'string' || adventure.framing.length === 0) {
        errors.push({
          path: `adventures.${adventureId}.framing`,
          message: `Adventure ${adventureId} requires non-empty framing.`,
        });
      }
      if (
        !Array.isArray(adventure.stages) ||
        !isRecord(adventure.stages[0]) ||
        !adventure.stages.every((stage) => isRecord(stage) && typeof stage.id === 'string')
      ) {
        errors.push({
          path: `adventures.${adventureId}.stages`,
          message: `Adventure ${adventureId} requires at least one stage with a string id.`,
        });
      } else {
        for (const rawStage of adventure.stages as Partial<AdventureStageDefinition>[]) {
          const stageId = String(rawStage.id);
          // Stage ids are namespaced by their adventure, so a stage id may repeat across adventures
          // without colliding, but two stages of *one* adventure may not.
          if (stageIds.has(`${adventureId}/${stageId}`)) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}`,
              message: `Adventure ${adventureId} declares stage ${stageId} more than once.`,
            });
          }
          stageIds.add(`${adventureId}/${stageId}`);

          if (typeof rawStage.title !== 'string' || rawStage.title.length === 0) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.title`,
              message: `Stage ${stageId} requires a non-empty title.`,
            });
          }
          if (!gameIds.has(rawStage.gameId as string)) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.gameId`,
              message: `Stage ${stageId} references an unknown game.`,
            });
          }
          const level = levelById.get(rawStage.levelId as string);
          if (!level) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.levelId`,
              message: `Stage ${stageId} references an unknown level.`,
            });
          } else if (level.gameId !== rawStage.gameId) {
            // A stage plays one game's mechanics, so a level from another game would silently run
            // the wrong rules rather than fail.
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.levelId`,
              message:
                `Stage ${stageId} pairs game ${String(rawStage.gameId)} with level ` +
                `${String(rawStage.levelId)}, which belongs to ${String(level.gameId)}.`,
            });
          }
          if ('questionIds' in rawStage) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.questionIds`,
              message: 'A stage must reference a level, not embed its own questions.',
            });
          }
          // Optional fields are checked when present rather than ignored: a `narrative` that is not a
          // string, or a `useRecommendedLevel` that is not a boolean, would otherwise reach a child as
          // an unusable screen or a truthy-looking string that selects no adaptive stage at all.
          if ('narrative' in rawStage && typeof rawStage.narrative !== 'string') {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.narrative`,
              message: `Stage ${stageId} narrative must be a string when present.`,
            });
          }
          if (
            'useRecommendedLevel' in rawStage &&
            typeof rawStage.useRecommendedLevel !== 'boolean'
          ) {
            errors.push({
              path: `adventures.${adventureId}.stages.${stageId}.useRecommendedLevel`,
              message: `Stage ${stageId} useRecommendedLevel must be a boolean when present.`,
            });
          }
        }
      }

      if (
        !Array.isArray(adventure.rewardIds) ||
        !adventure.rewardIds.every((id) => rewardIds.has(id as string))
      ) {
        errors.push({
          path: `adventures.${adventureId}.rewardIds`,
          message: `Adventure ${adventureId} must declare reward ids that exist in this pack.`,
        });
      }
      if (typeof adventure.locationId !== 'string' || !locationIds.has(adventure.locationId)) {
        errors.push({
          path: `adventures.${adventureId}.locationId`,
          message: `Adventure ${adventureId} references an unknown location.`,
        });
      }
    }
  }

  if (Array.isArray(pack.locations)) {
    // One place per skill. Two locations for the same skill would make "which place does this
    // practice develop" ambiguous, so it is rejected rather than resolved by array order.
    const skillOwner = new Map<string, string>();
    for (const location of pack.locations as Partial<LocationDefinition>[]) {
      const locationId = String(location.id);
      if (typeof location.skillId !== 'string' || !skillIds.has(location.skillId)) {
        errors.push({
          path: `locations.${locationId}.skillId`,
          message: `Location ${locationId} references an unknown skill.`,
        });
        continue;
      }
      const owner = skillOwner.get(location.skillId);
      if (owner !== undefined) {
        errors.push({
          path: `locations.${locationId}.skillId`,
          message: `Skill ${location.skillId} is already mapped to location ${owner}.`,
        });
        continue;
      }
      skillOwner.set(location.skillId, locationId);
      if (typeof location.name !== 'string' || location.name.length === 0) {
        errors.push({
          path: `locations.${locationId}.name`,
          message: `Location ${locationId} requires a non-empty name.`,
        });
      }
      if (
        location.emblem !== undefined &&
        (typeof location.emblem !== 'string' || location.emblem.length === 0)
      ) {
        errors.push({
          path: `locations.${locationId}.emblem`,
          message: `Location ${locationId} emblem must be a non-empty string when present.`,
        });
      }
      if (
        location.order !== undefined &&
        (!Number.isInteger(location.order) || location.order < 0)
      ) {
        errors.push({
          path: `locations.${locationId}.order`,
          message: `Location ${locationId} order must be a non-negative integer when present.`,
        });
      }
      if (location.assetId !== undefined && !assetIds.has(location.assetId)) {
        errors.push({
          path: `locations.${locationId}.assetId`,
          message: `Location ${locationId} references an unknown asset ${String(location.assetId)}.`,
        });
      }
    }
  }

  if (Array.isArray(pack.chapters)) {
    const finalesByGame = new Map<string, string>();
    const ordersByGame = new Map<string, Set<number>>();
    const rangesByGame = new Map<string, { from: number; to: number; id: string }[]>();

    // Level orders per game, used to reject a chapter range that can never match a real level. Built
    // defensively: a pack with malformed levels still gets its chapter errors, it just loses the
    // out-of-range check rather than crashing the validator.
    const levelOrdersByGame = new Map<string, number[]>();
    if (Array.isArray(pack.levels)) {
      for (const level of pack.levels as Partial<LevelDefinition>[]) {
        if (typeof level.gameId !== 'string' || !Number.isInteger(level.order)) continue;
        const orders = levelOrdersByGame.get(level.gameId) ?? [];
        orders.push(level.order as number);
        levelOrdersByGame.set(level.gameId, orders);
      }
    }

    for (const chapter of pack.chapters as Partial<ChapterDefinition>[]) {
      const chapterId = String(chapter.id);
      if (typeof chapter.gameId !== 'string' || !gameIds.has(chapter.gameId)) {
        errors.push({
          path: `chapters.${chapterId}.gameId`,
          message: `Chapter ${chapterId} references an unknown game.`,
        });
        continue;
      }
      if (typeof chapter.title !== 'string' || chapter.title.length === 0) {
        errors.push({
          path: `chapters.${chapterId}.title`,
          message: `Chapter ${chapterId} requires a non-empty title.`,
        });
      }
      const from = chapter.fromLevel;
      const to = chapter.toLevel;
      if (!Number.isInteger(from) || !Number.isInteger(to) || (from as number) < 1) {
        errors.push({
          path: `chapters.${chapterId}`,
          message: `Chapter ${chapterId} requires integer fromLevel and toLevel of at least 1.`,
        });
        continue;
      }
      // A descending or empty range would make the chapter match no level, or a level twice.
      if ((to as number) < (from as number)) {
        errors.push({
          path: `chapters.${chapterId}`,
          message: `Chapter ${chapterId} range is empty: fromLevel ${String(from)} exceeds toLevel ${String(to)}.`,
        });
        continue;
      }

      // Membership is an order range, so two chapters sharing a range would put one level in two
      // chapters and make `chapterForLevel` depend on declaration order. Overlap is rejected.
      const fromLevel = from as number;
      const toLevel = to as number;
      const siblings = rangesByGame.get(chapter.gameId) ?? [];
      const clash = siblings.find((range) => fromLevel <= range.to && toLevel >= range.from);
      if (clash) {
        errors.push({
          path: `chapters.${chapterId}`,
          message: `Chapter ${chapterId} range ${String(fromLevel)}-${String(toLevel)} overlaps chapter ${clash.id} (${clash.from}-${clash.to}).`,
        });
      } else {
        siblings.push({ from: fromLevel, to: toLevel, id: chapterId });
        rangesByGame.set(chapter.gameId, siblings);
      }

      // A range that matches no real level is an authoring slip: the child would see an empty
      // chapter they can never finish.
      const gameOrders = levelOrdersByGame.get(chapter.gameId);
      if (gameOrders && gameOrders.length > 0) {
        const matches = gameOrders.some((order) => order >= fromLevel && order <= toLevel);
        if (!matches) {
          errors.push({
            path: `chapters.${chapterId}`,
            message: `Chapter ${chapterId} range ${String(fromLevel)}-${String(toLevel)} contains no level of game ${chapter.gameId}.`,
          });
        }
      }

      if (chapter.order !== undefined) {
        if (!Number.isInteger(chapter.order) || (chapter.order as number) < 1) {
          errors.push({
            path: `chapters.${chapterId}.order`,
            message: `Chapter ${chapterId} order must be a positive integer when present.`,
          });
        } else {
          const seen = ordersByGame.get(chapter.gameId) ?? new Set<number>();
          if (seen.has(chapter.order as number)) {
            errors.push({
              path: `chapters.${chapterId}.order`,
              message: `Game ${chapter.gameId} has two chapters at order ${String(chapter.order)}.`,
            });
          }
          seen.add(chapter.order as number);
          ordersByGame.set(chapter.gameId, seen);
        }
      }
      if (chapter.isFinale) {
        const existing = finalesByGame.get(chapter.gameId);
        if (existing !== undefined) {
          errors.push({
            path: `chapters.${chapterId}.isFinale`,
            message: `Game ${chapter.gameId} already has finale chapter ${existing}.`,
          });
        } else {
          finalesByGame.set(chapter.gameId, chapterId);
        }
      }
    }

    // A game that authors chapters must have them cover every one of its levels. `chaptersForGame`
    // prefers authored chapters over derived ones, so a level the authored ranges miss would be
    // invisible in the adventure path: the child would finish it and see no chapter to advance to.
    // Games that author no chapters are exempt, since they fall back to size-based grouping.
    for (const [gameId, ranges] of rangesByGame) {
      const gameOrders = levelOrdersByGame.get(gameId);
      if (!gameOrders || gameOrders.length === 0) continue;
      const uncovered = gameOrders
        .filter((order) => !ranges.some((range) => order >= range.from && order <= range.to))
        .sort((a, b) => a - b);
      if (uncovered.length > 0) {
        errors.push({
          path: `chapters`,
          message:
            `Game ${gameId} has ${uncovered.length} level(s) outside every authored chapter ` +
            `(first: order ${String(uncovered[0])}).`,
        });
      }
    }
  }

  if (Array.isArray(pack.quests)) {
    // A quest is a real-world task, so its words were already written to be shown to a child and
    // parent together. Title, task, scope, and rewards are all checked here at authoring time, and
    // the child-safety review runs on the copy so an unsafe quest is rejected rather than shipped.
    const questScopes = new Set(['child', 'family']);
    for (const quest of pack.quests as Partial<QuestDefinition>[]) {
      const questId = String(quest.id);
      if (typeof quest.title !== 'string' || quest.title.trim().length === 0) {
        errors.push({
          path: `quests.${questId}.title`,
          message: `Quest ${questId} requires a non-empty title.`,
        });
      }
      if (typeof quest.task !== 'string' || quest.task.trim().length === 0) {
        errors.push({
          path: `quests.${questId}.task`,
          message: `Quest ${questId} requires a non-empty task.`,
        });
      }
      if (quest.scope !== undefined && !questScopes.has(quest.scope)) {
        errors.push({
          path: `quests.${questId}.scope`,
          message: `Quest ${questId} scope must be one of child, family when present.`,
        });
      }
      if (
        !Array.isArray(quest.rewardIds) ||
        quest.rewardIds.length === 0 ||
        !quest.rewardIds.every((id) => rewardIds.has(id as string))
      ) {
        errors.push({
          path: `quests.${questId}.rewardIds`,
          message: `Quest ${questId} must declare at least one reward id that exists in this pack.`,
        });
      }
      for (const finding of reviewQuestCopy({
        id: questId,
        title: quest.title ?? '',
        task: quest.task ?? '',
      })) {
        errors.push({
          path: finding.field,
          message: `Quest ${questId} ${finding.reason} in ${finding.field}: "${finding.value}".`,
        });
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
