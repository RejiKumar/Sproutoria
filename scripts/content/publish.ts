#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import process from 'node:process';

import { validateContentPack } from '../../src/data/model/validate';
import type { ContentPack } from '../../src/data/model/content';
import { buildContentDocument } from '../../src/content/publish';
import {
  bumpContentVersion,
  parseContentVersion,
  type VersionBump,
} from '../../src/content/versions';

const BUMP_VALUES = new Set<VersionBump>(['patch', 'minor', 'major']);

const USAGE = `content:publish — build an aggregate content document for Firestore.

Usage:
  node --import tsx scripts/content/publish.ts --pack <pack.json> [options]

Options:
  --pack <path>  Path to a valid content pack JSON file (required).
  --bump <bump>  Bump the pack version before publishing: patch | minor | major.
  --out <path>   Write the aggregate document JSON to <path>.
  --json         Print the aggregate document JSON to stdout.
  -h, --help     Show this help.
`;

interface CliOptions {
  packPath: string | null;
  bump: VersionBump | null;
  outPath: string | null;
  jsonOutput: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    packPath: null,
    bump: null,
    outPath: null,
    jsonOutput: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (arg === '--pack') {
      options.packPath = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === '--bump') {
      options.bump = (argv[i + 1] ?? null) as VersionBump | null;
      i += 1;
    } else if (arg === '--out') {
      options.outPath = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === '--json') {
      options.jsonOutput = true;
    }
  }
  return options;
}

function isSemanticVersion(version: string): boolean {
  const [major, minor, patch] = parseContentVersion(version);
  return /^\d+\.\d+\.\d+$/.test(version) && [major, minor, patch].every((n) => Number.isInteger(n));
}

function main(): number {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!options.packPath) {
    process.stderr.write('content:publish: FAILED -> missing --pack <path>\n');
    return 1;
  }
  if (options.bump && !BUMP_VALUES.has(options.bump)) {
    process.stderr.write(
      `content:publish: FAILED -> invalid --bump "${options.bump}" (patch | minor | major)\n`,
    );
    return 1;
  }

  let raw: string;
  try {
    raw = readFileSync(options.packPath, 'utf8');
  } catch (error) {
    process.stderr.write(
      `content:publish: FAILED -> cannot read pack: ${(error as Error).message}\n`,
    );
    return 1;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    process.stderr.write(
      `content:publish: FAILED -> pack is not valid JSON: ${(error as Error).message}\n`,
    );
    return 1;
  }

  const validation = validateContentPack(parsed);
  if (!validation.ok) {
    process.stderr.write('content:publish: FAILED -> invalid content pack:\n');
    for (const error of validation.errors) {
      process.stderr.write(`  - ${error.path}: ${error.message}\n`);
    }
    return 1;
  }

  const pack = parsed as ContentPack;
  if (!isSemanticVersion(pack.meta.version)) {
    process.stderr.write(
      `content:publish: FAILED -> meta.version "${pack.meta.version}" is not a semantic version (x.y.z)\n`,
    );
    return 1;
  }

  if (options.bump) {
    pack.meta = { ...pack.meta, version: bumpContentVersion(pack.meta.version, options.bump) };
  }

  const document = buildContentDocument(pack);
  if (options.outPath) {
    mkdirSync(dirname(options.outPath), { recursive: true });
    writeFileSync(options.outPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  }
  if (options.jsonOutput) {
    process.stdout.write(`${JSON.stringify(document)}\n`);
  } else {
    process.stdout.write(
      `content:publish -> pack="${pack.meta.packName}" locale=${pack.meta.locale} version=${pack.meta.version} checksum=${document.checksum}\n`,
    );
  }
  return 0;
}

process.exitCode = main();
