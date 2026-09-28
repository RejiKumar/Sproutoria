import { describe, expect, it } from '@jest/globals';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TABS_DIR = join(process.cwd(), 'app', '(tabs)');

function tabLayout(): string {
  return readFileSync(join(TABS_DIR, '_layout.tsx'), 'utf8');
}

function tabFiles(): string[] {
  return readdirSync(TABS_DIR)
    .filter((name) => name.endsWith('.tsx') && !name.startsWith('_'))
    .map((name) => name.replace(/\.tsx$/, ''))
    .sort();
}

describe('child navigation shell', () => {
  it('is exactly WORLD / DISCOVER / ME', () => {
    const layout = tabLayout();
    for (const title of ['WORLD', 'DISCOVER', 'ME']) {
      expect(layout).toContain(`title: '${title}'`);
    }
  });

  it('declares no Home or Play tab', () => {
    const layout = tabLayout();
    expect(layout).not.toContain("title: 'Home'");
    expect(layout).not.toContain("title: 'Play'");
    expect(layout).not.toContain("title: 'Progress'");
  });

  it('has exactly three tab screens', () => {
    // Each Tabs.Screen names its route, so the declared routes and the files on disk must agree.
    const declared = [...tabLayout().matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]);
    expect(declared.sort()).toEqual(['discover', 'me', 'world']);
    expect(tabFiles()).toEqual(['discover', 'me', 'world']);
  });

  it('launches into the world rather than a menu', () => {
    expect(tabLayout()).toContain('initialRouteName="world"');
  });

  it('keeps no index tab that would shadow the world', () => {
    expect(tabFiles()).not.toContain('index');
  });

  it('keeps play reachable as a route even though it is not a tab', () => {
    // The play route is a destination, not a tab. It must still exist and still be pushed.
    expect(readdirSync(join(process.cwd(), 'app', 'play'))).toContain('[gameId].tsx');
    const world = readFileSync(join(TABS_DIR, 'world.tsx'), 'utf8');
    expect(world).toContain('`/play/${id}');
  });

  it('sends the old world menu to discover, not to a removed play tab', () => {
    const world = readFileSync(join(TABS_DIR, 'world.tsx'), 'utf8');
    expect(world).toContain("router.push('/discover')");
    expect(world).not.toContain("router.push('/play')");
  });
});
