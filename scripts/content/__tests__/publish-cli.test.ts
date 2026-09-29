import { describe, expect, it } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import * as path from 'node:path';
import * as process from 'node:process';

import { validateContentDocument } from '../../../src/content/publish';

const CLI = path.join(process.cwd(), 'scripts', 'content', 'publish.ts');
const BUNDLED_PACK = path.join('src', 'data', 'bundled', 'content-pack.json');

function runCli(...args: string[]): string {
  return execFileSync(process.execPath, ['--import', 'tsx', CLI, ...args], {
    encoding: 'utf8',
    cwd: process.cwd(),
    timeout: 60_000,
  });
}

describe('content:publish CLI', () => {
  it('builds a document the app validation accepts, with a bumped version', () => {
    const out = runCli('--pack', BUNDLED_PACK, '--bump', 'patch', '--json');
    const result = validateContentDocument(JSON.parse(out) as unknown);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.document.pack.meta.version).toBe('0.6.1');
      expect(result.document.checksum).toMatch(/^sha-fnv1a:[0-9a-f]{8}$/);
    }
  });

  it('prints the summary line with version and checksum by default', () => {
    const out = runCli('--pack', BUNDLED_PACK);
    expect(out).toMatch(
      /content:publish -> pack="wondersprout-seed-v4" locale=en version=0\.6\.0 checksum=sha-fnv1a:[0-9a-f]{8}/,
    );
  });
});
