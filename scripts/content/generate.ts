#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

import {
  DEFAULT_GEMINI_MODEL,
  fragmentsFromAccepted,
  generateQuestions,
  MAX_QUESTIONS_PER_REQUEST,
  SUPPORTED_AGE_BANDS,
  type GenerationAgeBand,
  type GenerationRequest,
} from '../../src/content/generation';
import { QUESTION_KINDS, type QuestionKind } from '../../src/data/model/content';
import { validateContentPack } from '../../src/data/model/validate';
import type { ContentPack } from '../../src/data/model/content';

const USAGE = `content:generate — author question text with Gemini, offline from the app.

Usage:
  node --import tsx scripts/content/generate.ts --game <id> [options]

Options:
  --game <id>       Game to author for (required). Must exist in the pack.
  --pack <path>     Pack that supplies game/skill context and existing ids
                    (default: src/data/bundled/content-pack.json).
  --level <n>       Level order to author for (default: the game's last level).
  --kind <kind>     Question kind, one of: ${QUESTION_KINDS.join(', ')}.
                    Default: the kind used most by that game's questions.
  --age-band <b>    One of: ${SUPPORTED_AGE_BANDS.join(', ')} (default: early).
  --difficulty <n>  1-5 (default: the level's authored difficulty, else 1).
  --count <n>       How many questions to request, 1-${MAX_QUESTIONS_PER_REQUEST}
                    (default: 5). Refused before any network call when too high.
  --out <path>      Write the generated questions here. Only written when every
                    question validates.
  --dry-run         Run generation and validation, print a summary, write nothing.
  -h, --help        Show this help.

Environment:
  GEMINI_API_KEY    Required. Read only here in Node; never bundled into the app.
  GEMINI_MODEL      Optional model override (default: ${DEFAULT_GEMINI_MODEL}).

Generated output is a draft until it passes local validation against the Stage 04
content rules. Nothing is published here: ship it with "npm run content:publish".
`;

interface CliOptions {
  packPath: string;
  gameId: string | null;
  levelOrder: number | null;
  kind: QuestionKind | null;
  ageBand: GenerationAgeBand;
  difficulty: number | null;
  count: number;
  outPath: string | null;
  dryRun: boolean;
  help: boolean;
}

const DEFAULT_PACK_PATH = 'src/data/bundled/content-pack.json';
const DEFAULT_COUNT = 5;

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    packPath: DEFAULT_PACK_PATH,
    gameId: null,
    levelOrder: null,
    kind: null,
    ageBand: 'early',
    difficulty: null,
    count: DEFAULT_COUNT,
    outPath: null,
    dryRun: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--pack') {
      options.packPath = argv[++i] ?? DEFAULT_PACK_PATH;
    } else if (arg === '--game') {
      options.gameId = argv[++i] ?? null;
    } else if (arg === '--level') {
      options.levelOrder = Number(argv[++i]);
    } else if (arg === '--kind') {
      const value = argv[++i];
      if (value && !(QUESTION_KINDS as readonly string[]).includes(value)) {
        process.stderr.write(
          `content:generate: FAILED -> invalid --kind "${value}" (${QUESTION_KINDS.join(' | ')})\n`,
        );
        process.exit(1);
      }
      options.kind = (value as QuestionKind | undefined) ?? null;
    } else if (arg === '--age-band') {
      const value = argv[++i];
      if (value && !(SUPPORTED_AGE_BANDS as readonly string[]).includes(value)) {
        process.stderr.write(
          `content:generate: FAILED -> invalid --age-band "${value}" (${SUPPORTED_AGE_BANDS.join(' | ')})\n`,
        );
        process.exit(1);
      }
      options.ageBand = (value as GenerationAgeBand | undefined) ?? 'early';
    } else if (arg === '--difficulty') {
      options.difficulty = Number(argv[++i]);
    } else if (arg === '--count') {
      options.count = Number(argv[++i]);
    } else if (arg === '--out') {
      options.outPath = argv[++i] ?? null;
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    }
  }
  return options;
}

function dominantKind(pack: ContentPack, gameId: string): QuestionKind {
  const counts = new Map<QuestionKind, number>();
  for (const question of pack.questions) {
    if (question.gameId !== gameId) continue;
    counts.set(question.kind, (counts.get(question.kind) ?? 0) + 1);
  }
  let best: QuestionKind | null = null;
  let bestCount = 0;
  for (const [kind, count] of counts) {
    if (count > bestCount) {
      best = kind;
      bestCount = count;
    }
  }
  return best ?? 'pick-one';
}

async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!options.gameId) {
    process.stderr.write('content:generate: FAILED -> missing --game <id>\n');
    return 1;
  }
  if (!Number.isInteger(options.count) || options.count < 1) {
    process.stderr.write(
      `content:generate: FAILED -> invalid --count "${String(options.count)}" (positive integer)\n`,
    );
    return 1;
  }
  if (options.count > MAX_QUESTIONS_PER_REQUEST) {
    process.stderr.write(
      `content:generate: FAILED -> --count ${options.count} exceeds the maximum of ${MAX_QUESTIONS_PER_REQUEST}. No request was made.\n`,
    );
    return 1;
  }

  // Local validation happens before the credential check on purpose: the pack is deterministic and
  // offline, so a bad game id or level should be reported without asking for a secret, and without
  // any chance of reaching the network.
  const packPath = resolve(process.cwd(), options.packPath);
  let pack: ContentPack;
  try {
    pack = JSON.parse(readFileSync(packPath, 'utf8')) as ContentPack;
  } catch (error) {
    process.stderr.write(
      `content:generate: FAILED -> cannot read pack: ${(error as Error).message}\n`,
    );
    return 1;
  }

  const game = pack.games.find((entry) => entry.id === options.gameId);
  if (!game) {
    process.stderr.write(`content:generate: FAILED -> unknown game id "${options.gameId}"\n`);
    return 1;
  }
  const gameLevels = pack.levels
    .filter((level) => level.gameId === game.id)
    .sort((a, b) => a.order - b.order);
  if (gameLevels.length === 0) {
    process.stderr.write(
      `content:generate: FAILED -> game "${game.id}" has no levels. Run "npm run content:levels" first.\n`,
    );
    return 1;
  }

  const levelOrder = options.levelOrder ?? (gameLevels.at(-1) as (typeof gameLevels)[number]).order;
  const level = gameLevels.find((entry) => entry.order === levelOrder);
  if (!level) {
    process.stderr.write(
      `content:generate: FAILED -> game "${game.id}" has no level ${levelOrder} (max ${gameLevels.length}).\n`,
    );
    return 1;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    process.stderr.write(
      'content:generate: FAILED -> GEMINI_API_KEY is not set. Copy .env.example to .env, add your key, then retry. Nothing was written.\n',
    );
    return 1;
  }

  const skillId = game.skillIds[0] ?? '';
  const skillName =
    pack.skills.find((entry) => entry.id === skillId)?.name ?? pack.skills[0]?.name ?? 'general';

  const request: GenerationRequest = {
    skill: skillName,
    gameId: game.id,
    gameName: game.name,
    ageBand: options.ageBand,
    difficulty: options.difficulty ?? level.difficulty ?? 1,
    levelOrder: level.order,
    kind: options.kind ?? dominantKind(pack, game.id),
    count: options.count,
  };

  const result = await generateQuestions(request, {
    context: {
      knownGameIds: pack.games.map((entry) => entry.id),
      maxLevelOrder: gameLevels.length,
    },
    call: {
      apiKey,
      model: process.env.GEMINI_MODEL || undefined,
    },
  });

  if (!result.ok) {
    if (result.failure) {
      process.stderr.write(
        `content:generate: FAILED -> ${result.failure.code}: ${result.failure.message}\n`,
      );
    } else {
      process.stderr.write(
        `content:generate: FAILED -> ${result.rejected.length} question(s) rejected. Nothing was written:\n`,
      );
      for (const rejected of result.rejected) {
        process.stderr.write(`  - ${rejected.id}: ${rejected.reasons.join(', ')}\n`);
        if (rejected.detail) {
          process.stderr.write(`      detail: ${rejected.detail}\n`);
        }
      }
    }
    return 1;
  }

  const fragments = fragmentsFromAccepted(result.questions, request, {
    levelId: level.id,
    startOrder: level.questionIds.length + 1,
  });

  // Prove the fragments would be legal in a real pack before offering to write them.
  const candidate: ContentPack = {
    ...pack,
    questions: [...pack.questions, ...fragments],
  };
  const validation = validateContentPack(candidate);
  if (!validation.ok) {
    process.stderr.write(
      'content:generate: FAILED -> generated questions break pack validation:\n',
    );
    for (const error of validation.errors) {
      process.stderr.write(`  - ${error.path}: ${error.message}\n`);
    }
    return 1;
  }

  if (options.dryRun) {
    process.stdout.write(
      `content:generate -> OK model=${result.model} accepted=${fragments.length} level=${level.id} (dry run, nothing written)\n`,
    );
    return 0;
  }

  if (!options.outPath) {
    process.stdout.write(
      `content:generate -> OK model=${result.model} accepted=${fragments.length} level=${level.id} (no --out, nothing written)\n`,
    );
    for (const fragment of fragments) {
      process.stdout.write(`  ${fragment.id}: ${fragment.prompt}\n`);
    }
    return 0;
  }

  const outPath = resolve(process.cwd(), options.outPath);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    `${JSON.stringify(
      {
        generatedBy: 'content:generate',
        model: result.model,
        packName: pack.meta.packName,
        level: { id: level.id, gameId: game.id, order: level.order },
        questions: fragments,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
  process.stdout.write(
    `content:generate -> OK model=${result.model} accepted=${fragments.length} out=${options.outPath}\n`,
  );
  return 0;
}

void main().then((code) => {
  process.exitCode = code;
});
