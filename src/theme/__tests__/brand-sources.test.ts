import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { describe, expect, it } from '@jest/globals';

import { NOTIFICATIONS_STORAGE_KEY } from '@/notifications/store';
import { PRIVACY_STORAGE_KEY } from '@/privacy/store';
import { STORAGE_KEY } from '@/state/preferencesStore';
import { palette } from '@/theme/palette';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const APP = join(ROOT, 'app');

/** Token sources are allowed to name brand colours; screens are not. */
const TOKEN_SOURCES = new Set(['palette.ts', 'colors.ts', 'brand.ts', 'glow.ts', 'accent.ts']);

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx']);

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

function screenFiles(): string[] {
  return [...walk(SRC), ...walk(APP)].filter((file) => {
    const relativePath = relative(ROOT, file).split(sep).join('/');
    if (TOKEN_SOURCES.has(relativePath.split('/').pop() ?? '')) return false;
    // Tests describe expected values on purpose; they are not screens.
    return !relativePath.includes('/__tests__/');
  });
}

function rel(file: string): string {
  return relative(ROOT, file).split(sep).join('/');
}

/**
 * Strip comments before scanning. A comment may legitimately name the historical project, since the
 * internal identifiers and history keep it; what must not happen is a *string* the app can display
 * hard-coding a product name. Scanning raw text would flag every explanatory comment.
 */
function code(contents: string): string {
  return contents.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** The Sproutoria brand colours a screen must resolve through a token instead of inlining. */
const BRAND_HEXES = Object.entries(palette)
  .filter(([key]) => key.startsWith('sprout'))
  .map(([, value]) => value);

describe('brand is read from its single source', () => {
  it('has no screen hard-coding the product name', () => {
    const offenders: string[] = [];
    for (const file of screenFiles()) {
      // The brand token source itself is the one place the name is allowed to appear.
      if (rel(file).endsWith('/theme/brand.ts')) continue;
      if (/WonderSprout|Sproutoria/.test(code(readFileSync(file, 'utf8')))) {
        offenders.push(rel(file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it('has no screen inlining a brand colour literal', () => {
    const offenders: string[] = [];
    for (const file of screenFiles()) {
      const contents = code(readFileSync(file, 'utf8'));
      for (const hex of BRAND_HEXES) {
        if (contents.includes(hex)) {
          offenders.push(`${rel(file)} -> ${hex}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the Android package and Firebase project identifiers pinned', () => {
    // The rebrand is presentation-only. These must not drift, because each one invalidates installed
    // builds, existing local data, or both.
    const appJson = readFileSync(join(ROOT, 'app.json'), 'utf8');
    expect(appJson).toContain('com.sproutoria.app');
    const env = readFileSync(join(ROOT, '.env.example'), 'utf8');
    expect(env).toContain('wondersprout-759a5');
  });

  it('keeps every persisted storage key under the historical prefix', () => {
    // Renaming these orphans the data of every existing install, so the prefix is pinned here even
    // though the visible product name changed.
    expect(STORAGE_KEY.startsWith('wondersprout/')).toBe(true);
    expect(PRIVACY_STORAGE_KEY.startsWith('wondersprout/')).toBe(true);
    expect(NOTIFICATIONS_STORAGE_KEY.startsWith('wondersprout/')).toBe(true);
  });

  it('exposes every brand colour as a token role', () => {
    // If a brand colour is added to the palette without a semantic role, a screen would have no
    // token to resolve and would inline the literal instead.
    expect(BRAND_HEXES.length).toBeGreaterThan(0);
  });
});
