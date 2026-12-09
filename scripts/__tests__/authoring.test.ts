import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { describe, expect, it } from '@jest/globals';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const APP = join(ROOT, 'app');
const GENERATION_DIR = join(SRC, 'content', 'generation');

/** Every file the React Native bundle can pull in. */
const BUNDLE_ROOTS = [SRC, APP];

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (SOURCE_EXTENSIONS.has(full.slice(full.lastIndexOf('.')))) {
      out.push(full);
    }
  }
  return out;
}

function importSpecifiers(contents: string): string[] {
  const specifiers: string[] = [];
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of contents.matchAll(pattern)) {
      if (match[1]) specifiers.push(match[1]);
    }
  }
  return specifiers;
}

function bundleFiles(): string[] {
  return BUNDLE_ROOTS.flatMap((root) => walk(root));
}

describe('generation module stays outside the app bundle', () => {
  it('finds the generation sources it is checking', () => {
    expect(walk(GENERATION_DIR).length).toBeGreaterThan(0);
  });

  it('is not imported by anything under src/ or app/ outside its own directory', () => {
    const offenders: string[] = [];
    for (const file of bundleFiles()) {
      if (file.startsWith(GENERATION_DIR)) continue;
      for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
        if (specifier.includes('content/generation')) {
          offenders.push(`${relative(ROOT, file).split(sep).join('/')} -> ${specifier}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the learning engine on a narrow offline import surface', () => {
    // The deterministic learning engine lives in src/adaptive and is reachable from the game loop.
    // Its own files may only reach core derivation modules; anything else (generation, Gemini,
    // firebase, storage) would drag the authoring or network stack into the child experience.
    const learningEngine = ['index.ts', 'mastery.ts', 'review.ts', 'demonstrated.ts'].map((name) =>
      join(SRC, 'adaptive', name),
    );
    const allowedPrefixes = ['@/adaptive', '@/data/model', '@/game/', '@/progression'];
    const forbiddenTokens = ['content/generation', 'gemini', 'firebase'];
    const offenders: string[] = [];
    for (const file of learningEngine) {
      for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
        if (
          specifier.startsWith('@/') &&
          !allowedPrefixes.some((prefix) => specifier.startsWith(prefix))
        ) {
          offenders.push(`${relative(ROOT, file).split(sep).join('/')} -> ${specifier}`);
        }
        for (const token of forbiddenTokens) {
          if (specifier.includes(token)) {
            offenders.push(`${relative(ROOT, file).split(sep).join('/')} -> ${specifier}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('never imports the Gemini client from the content store or app shell', () => {
    // The runtime content path must not grow a dependency on the authoring tool.
    for (const file of [join(SRC, 'content', 'store.ts'), join(SRC, 'data', 'index.ts')]) {
      const contents = readFileSync(file, 'utf8');
      expect(contents).not.toContain('content/generation');
    }
  });

  it('does not reference an AI SDK or API key from inside the bundle', () => {
    // The generation directory itself is the authoring tool, not bundle code; it is reachable only
    // from the tsx scripts. Everything else in src/ and app/ must be free of AI references.
    const offenders: string[] = [];
    for (const file of bundleFiles()) {
      if (file.startsWith(GENERATION_DIR)) continue;
      const contents = readFileSync(file, 'utf8');
      if (
        contents.includes('generativelanguage.googleapis.com') ||
        contents.includes('GEMINI_API_KEY')
      ) {
        offenders.push(relative(ROOT, file).split(sep).join('/'));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the Gemini key out of every EXPO_PUBLIC_ variable', () => {
    const env = readFileSync(join(ROOT, '.env.example'), 'utf8');
    // An EXPO_PUBLIC_ value is inlined into the bundle at build time and is therefore public.
    const publicKeys = env
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith('EXPO_PUBLIC_') && line.includes('GEMINI'));
    expect(publicKeys).toEqual([]);
    // The server-side placeholder must exist and must be empty.
    expect(env).toMatch(/^GEMINI_API_KEY=\s*$/m);
  });

  it('declares the authoring scripts as Node-only tsx entry points', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['content:generate']).toMatch(/^tsx /);
    expect(pkg.scripts['content:levels']).toMatch(/^tsx /);
    // Nothing in the app's own start path may invoke the authoring tools.
    expect(pkg.scripts.start ?? '').not.toContain('content:');
  });
});

describe('authoring scripts fail closed', () => {
  const PACK = join(ROOT, 'src', 'data', 'bundled', 'content-pack.json');

  function run(args: string[]): { status: number; output: string } {
    // `shell: true` is required on Windows, where npx is a .cmd shim.
    const result = spawnSync('npx tsx ' + args.map((arg) => JSON.stringify(arg)).join(' '), {
      cwd: ROOT,
      encoding: 'utf8',
      shell: true,
      timeout: 120_000,
    });
    return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
  }

  it('refuses to author without GEMINI_API_KEY and does not write a file', () => {
    const before = readFileSync(PACK, 'utf8');
    // --game must be supplied first: the CLI rejects missing arguments before it reaches the key.
    const output = run([
      'scripts/content/generate.ts',
      '--game',
      'game-monster-count',
      '--count',
      '1',
    ]);
    expect(output.status).not.toBe(0);
    expect(output.output).toMatch(/GEMINI_API_KEY/);
    expect(readFileSync(PACK, 'utf8')).toBe(before);
  });

  it('requires an explicit game id', () => {
    const output = run(['scripts/content/generate.ts', '--count', '1']);
    expect(output.status).not.toBe(0);
    expect(output.output).toMatch(/--game/);
  });

  it('rejects every invalid argument before it can author anything', () => {
    const before = readFileSync(PACK, 'utf8');
    const cases: { name: string; args: string[]; expect: RegExp }[] = [
      {
        name: 'an unbounded count',
        args: ['--game', 'game-monster-count', '--count', '500'],
        expect: /count/i,
      },
      { name: 'an unknown game', args: ['--game', 'game-nope'], expect: /game/i },
      {
        name: 'a missing level',
        args: ['--game', 'game-monster-count', '--level', '9999'],
        expect: /level/i,
      },
      {
        name: 'an unsupported kind',
        args: ['--game', 'game-monster-count', '--kind', 'free-text'],
        expect: /kind/i,
      },
      {
        name: 'an unsupported age band',
        args: ['--game', 'game-monster-count', '--age-band', 'teen'],
        expect: /age/i,
      },
    ];
    for (const { name, args, expect } of cases) {
      const output = run(['scripts/content/generate.ts', ...args]);
      if (output.status === 0) {
        throw new Error(`${name}: expected a non-zero exit, got 0. Output: ${output.output}`);
      }
      if (!expect.test(output.output)) {
        throw new Error(`${name}: output did not match ${expect}. Output: ${output.output}`);
      }
    }
    expect(readFileSync(PACK, 'utf8')).toBe(before);
  });

  it('prints usage for --help without failing', () => {
    const output = run(['scripts/content/generate.ts', '--help']);
    expect(output.output.toLowerCase()).toContain('usage');
  });

  it('keeps extend-levels on the same dry-run contract and never writes on --dry-run', () => {
    const before = readFileSync(PACK, 'utf8');
    const output = run(['scripts/content/extend-levels.ts', '--up-to', '25', '--dry-run']);
    expect(output.status).toBe(0);
    expect(readFileSync(PACK, 'utf8')).toBe(before);
  });

  it('rejects a non-positive or non-integer level target', () => {
    for (const target of ['0', '-5', '2.5', 'abc']) {
      const output = run(['scripts/content/extend-levels.ts', '--up-to', target, '--dry-run']);
      expect([target, output.status]).toEqual([target, 1]);
    }
  });

  it('rejects an unknown game for level extension', () => {
    const output = run([
      'scripts/content/extend-levels.ts',
      '--up-to',
      '12',
      '--game',
      'game-nope',
      '--dry-run',
    ]);
    expect(output.status).not.toBe(0);
    expect(output.output).toMatch(/game/i);
  });
});
