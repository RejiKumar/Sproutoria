import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  narrate,
  playCue,
  setAudioServiceForTesting,
  useAudioSettings,
  type AudioService,
} from '@/audio';

function makeService() {
  const service = {
    playCue: jest.fn(async () => undefined),
    speak: jest.fn(async () => undefined),
    stopSpeaking: jest.fn(async () => undefined),
  };
  return service satisfies AudioService;
}

describe('audio settings and helpers', () => {
  let service: ReturnType<typeof makeService>;

  beforeEach(() => {
    service = makeService();
    setAudioServiceForTesting(service);
    useAudioSettings.setState({ soundEnabled: true, narrationEnabled: true });
  });

  afterEach(() => setAudioServiceForTesting(null));

  it('plays cues and narrates by default', () => {
    playCue('correct');
    narrate('How many stars?');
    expect(service.playCue).toHaveBeenCalledWith('correct');
    expect(service.speak).toHaveBeenCalledWith('How many stars?');
  });

  it('is silent when sound is off', () => {
    useAudioSettings.getState().setSoundEnabled(false);
    playCue('wrong');
    expect(service.playCue).not.toHaveBeenCalled();
  });

  it('skips narration when off, but an explicit tap still reads aloud', () => {
    useAudioSettings.getState().setNarrationEnabled(false);
    expect(service.stopSpeaking).toHaveBeenCalled();
    narrate('auto');
    expect(service.speak).not.toHaveBeenCalled();
    narrate('tapped', true);
    expect(service.speak).toHaveBeenCalledWith('tapped');
  });
});
