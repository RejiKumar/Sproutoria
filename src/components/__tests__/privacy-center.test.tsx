import AsyncStorage from '@react-native-async-storage/async-storage';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import { PrivacyCenter } from '@/components/privacy-center';
import { setEraserForTesting, type EraseService } from '@/privacy/erase';
import { defaultPrivacyPreferences, selectAnalyticsOptIn, usePrivacyStore } from '@/privacy/store';

class FakeEraser implements EraseService {
  result: 'erased' | 'unavailable' | 'failed';

  constructor(result: 'erased' | 'unavailable' | 'failed') {
    this.result = result;
  }

  async erase(): Promise<'erased' | 'unavailable' | 'failed'> {
    return this.result;
  }
}

describe('PrivacyCenter', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    usePrivacyStore.setState({ preferences: { ...defaultPrivacyPreferences } });
    setEraserForTesting(new FakeEraser('erased'));
  });

  afterEach(() => {
    setEraserForTesting(null);
    jest.clearAllMocks();
  });

  it('shows the privacy inventory and analytics note', async () => {
    await render(<PrivacyCenter />);
    expect(screen.getByText('Privacy')).toBeTruthy();
    expect(screen.getByText("Usage analytics won't be sent in this build.")).toBeTruthy();
  });

  it('toggles the analytics opt-in and persists it', async () => {
    const user = userEvent.setup();
    await render(<PrivacyCenter />);
    expect(screen.getByText('Turn on usage analytics')).toBeTruthy();
    await user.press(screen.getByText('Turn on usage analytics'));
    expect(screen.getByText('Turn off usage analytics')).toBeTruthy();
    expect(selectAnalyticsOptIn(usePrivacyStore.getState())).toBe(true);
  });

  it('requires confirmation before erasing and reports success', async () => {
    const user = userEvent.setup();
    await render(<PrivacyCenter />);
    await user.press(screen.getByText('Erase local data'));
    expect(screen.getByText('Erase everything')).toBeTruthy();
    await user.press(screen.getByText('Erase everything'));
    expect(await screen.findByText('Local data erased.')).toBeTruthy();
    expect(screen.queryByText('Erase everything')).toBeNull();
  });

  it('cancels the erase flow without erasing', async () => {
    const user = userEvent.setup();
    await render(<PrivacyCenter />);
    await user.press(screen.getByText('Erase local data'));
    await user.press(screen.getByText('Cancel'));
    expect(screen.queryByText('Erase everything')).toBeNull();
    expect(screen.queryByText('Local data erased.')).toBeNull();
  });

  it('surfaces erase failures honestly', async () => {
    setEraserForTesting(new FakeEraser('failed'));
    const user = userEvent.setup();
    await render(<PrivacyCenter />);
    await user.press(screen.getByText('Erase local data'));
    await user.press(screen.getByText('Erase everything'));
    expect(await screen.findByText('Erase failed. Nothing was removed.')).toBeTruthy();
  });
});
