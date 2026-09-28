#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

import { extendPackLevels } from '../../src/data/model/extendLevels';
import { validateContentPack } from '../../src/data/model/validate';
import type { ContentPack } from '../../src/data/model/content';

const USAGE = `content:levels — extend a content pack to an arbitrary number of levels per game.

Usage:
  node --import tsx scripts/content/extend-levels.ts [options]

Options:
  --pack <path>     Pack JSON to read and rewrite in place
                    (default: src/data/bundled/content-pack.json).
  --up-to <n>       Target level count per game. Any positive integer; there is
                    no maximum (default: 12, which reaches the gated range).
  --game <id>       Extend only this game id. Repeat for several games.
  --dry-run         Report what would be added without writing the file.
  -h, --help        Show this help.

Examples:
  npm run content:levels -- --up-to 12
  npm run content:levels -- --game game-monster-count --up-to 100 --dry-run

New levels reuse the question ids the game already owns, so the pack stays valid
and no previously authored question is dropped. Use "npm run content:generate"
to author new question text for those levels, then "npm run content:publish".

Levels appended past a game's last authored chapter are covered by new size-based
chapters, because authored chapters are preferred over derived ones when reading a
game. Renaming the titles of those generated chapters is a content edit, not a
schema change.
`;

interface CliOptions {
  packPath: string;
  upTo: number;
  gameIds: string[];
  dryRun: boolean;
  help: boolean;
}

const DEFAULT_PACK_PATH = 'src/data/bundled/content-pack.json';
const DEFAULT_UP_TO = 12;

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    packPath: DEFAULT_PACK_PATH,
    upTo: DEFAULT_UP_TO,
    gameIds: [],
    dryRun: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--pack') {
      options.packPath = argv[++i] ?? DEFAULT_PACK_PATH;
    } else if (arg === '--up-to') {
      options.upTo = Number(argv[++i]);
    } else if (arg === '--game') {
      const id = argv[++i];
      if (id) options.gameIds.push(id);
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    }
  }
  return options;
}

function main(): number {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!Number.isInteger(options.upTo) || options.upTo < 1) {
    process.stderr.write(
      `content:levels: FAILED -> invalid --up-to "${String(options.upTo)}" (positive integer)\n`,
    );
    return 1;
  }

  const packPath = resolve(process.cwd(), options.packPath);
  let pack: ContentPack;
  try {
    pack = JSON.parse(readFileSync(packPath, 'utf8')) as ContentPack;
  } catch (error) {
    process.stderr.write(
      `content:levels: FAILED -> cannot read pack: ${(error as Error).message}\n`,
    );
    return 1;
  }

  const questionCountBefore = pack.questions.length;
  let addedLevelIds: string[] = [];
  let addedChapterIds: string[] = [];
  try {
    if (options.gameIds.length > 0) {
      for (const gameId of options.gameIds) {
        const result = extendPackLevels(pack, options.upTo, gameId);
        pack = result.pack;
        addedLevelIds = [...addedLevelIds, ...result.addedLevelIds];
        addedChapterIds = [...addedChapterIds, ...result.addedChapterIds];
      }
    } else {
      const result = extendPackLevels(pack, options.upTo);
      pack = result.pack;
      addedLevelIds = result.addedLevelIds;
      addedChapterIds = result.addedChapterIds;
    }
  } catch (error) {
    process.stderr.write(`content:levels: FAILED -> ${(error as Error).message}\n`);
    return 1;
  }

  if (pack.questions.length !== questionCountBefore) {
    process.stderr.write(
      `content:levels: FAILED -> question count changed (${questionCountBefore} -> ${pack.questions.length}); ` +
        'levels may only reuse existing questions.\n',
    );
    return 1;
  }

  const validation = validateContentPack(pack);
  if (!validation.ok) {
    process.stderr.write('content:levels: FAILED -> extension produced an invalid pack:\n');
    for (const error of validation.errors) {
      process.stderr.write(`  - ${error.path}: ${error.message}\n`);
    }
    return 1;
  }

  const verb = options.dryRun ? 'would add' : 'added';
  const chapterPart =
    addedChapterIds.length > 0
      ? ` chapters ${verb}=${addedChapterIds.length}`
      : ' chapters added=0';
  process.stdout.write(
    `content:levels -> levels=${pack.levels.length} upTo=${options.upTo} ${verb}=${addedLevelIds.length}${chapterPart}` +
      `${options.dryRun ? ' (dry run, nothing written)' : ''}\n`,
  );

  if (!options.dryRun) {
    writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  }
  return 0;
}

process.exitCode = main();
