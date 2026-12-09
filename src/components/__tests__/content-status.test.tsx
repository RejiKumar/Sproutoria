import { afterEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { ContentStatus } from '@/components/content-status';
import { makePack } from '@/content/__tests__/fixtures';
import { resetContentStore, useContentStore } from '@/content/store';
import bundled from '@/data/bundled/content-pack.json';

const BUNDLED_VERSION = (bundled as { meta: { version: string } }).meta.version;

describe('ContentStatus', () => {
  afterEach(() => {
    resetContentStore();
  });

  it('shows the bundled version by default', async () => {
    await render(<ContentStatus />);
    expect(screen.getByTestId('content-status')).toBeTruthy();
    expect(screen.getByText(`Bundled content v${BUNDLED_VERSION}`)).toBeTruthy();
  });

  it('shows the installed remote version after an update', async () => {
    useContentStore.getState().installRemotePack(
      makePack({
        meta: { schemaVersion: 1, version: '0.5.0', packName: 'remote', locale: 'en' },
      }),
      1,
    );
    await render(<ContentStatus />);
    expect(screen.getByText('Content updated to v0.5.0')).toBeTruthy();
  });
});
