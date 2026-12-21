import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { getAudioService, type SoundCue } from '@/audio/service';

export const AUDIO_STORAGE_KEY = 'wondersprout/audio/v1';

export interface AudioSettingsStore {
  soundEnabled: boolean;
  narrationEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;
  setNarrationEnabled: (value: boolean) => void;
}

export const useAudioSettings = create<AudioSettingsStore>()(
  persist(
    (set) => ({
      soundEnabled: true,
      narrationEnabled: true,
      setSoundEnabled: (value) => set({ soundEnabled: value }),
      setNarrationEnabled: (value) => {
        if (!value) {
          void getAudioService().stopSpeaking();
        }
        set({ narrationEnabled: value });
      },
    }),
    {
      name: AUDIO_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        soundEnabled: state.soundEnabled,
        narrationEnabled: state.narrationEnabled,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AudioSettingsStore>;
        return {
          ...current,
          soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : true,
          narrationEnabled: typeof p.narrationEnabled === 'boolean' ? p.narrationEnabled : true,
        };
      },
    },
  ),
);

/** Plays a sound effect if the child/parent has sound on. */
export function playCue(cue: SoundCue): void {
  if (useAudioSettings.getState().soundEnabled) {
    void getAudioService().playCue(cue);
  }
}

/** Silences any read-aloud in progress, e.g. when the child leaves the screen. */
export function stopNarration(): void {
  void getAudioService().stopSpeaking();
}

/** Reads text aloud if narration is on. `force` is for an explicit "read to me" tap. */
export function narrate(text: string, force = false, queue = false): void {
  if (force || useAudioSettings.getState().narrationEnabled) {
    const audio = getAudioService();
    if (queue && audio.speakQueued) {
      void audio.speakQueued(text);
    } else {
      void audio.speak(text);
    }
  }
}

/** Resolves when any read-aloud in progress has finished, so UI can wait before moving on. */
export function isNarrating(): boolean {
  return getAudioService().isSpeaking?.() ?? false;
}

export function whenNarrationIdle(): Promise<void> {
  return getAudioService().whenIdle?.() ?? Promise.resolve();
}
