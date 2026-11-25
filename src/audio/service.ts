/* eslint-disable @typescript-eslint/no-require-imports -- native modules are required lazily on purpose */
export type SoundCue = 'tap' | 'correct' | 'wrong' | 'reward';

export interface AudioService {
  /** Plays a short UI sound effect. Never throws; failures are swallowed. */
  playCue(cue: SoundCue): Promise<void>;
  /** Reads text aloud, replacing anything currently being spoken. */
  speak(text: string): Promise<void>;
  stopSpeaking(): Promise<void>;
}

export class NoopAudioService implements AudioService {
  async playCue(_cue: SoundCue): Promise<void> {}

  async speak(_text: string): Promise<void> {}

  async stopSpeaking(): Promise<void> {}
}

interface PlayerLike {
  seekTo(seconds: number): Promise<void> | void;
  play(): void;
}

/** Real implementation over expo-audio (effects) and expo-speech (read-aloud). */
export class ExpoAudioService implements AudioService {
  private players: Partial<Record<SoundCue, PlayerLike>> = {};

  private getPlayer(cue: SoundCue): PlayerLike {
    const existing = this.players[cue];
    if (existing) {
      return existing;
    }
    // Required lazily so a missing native module can never break app startup.
    const { createAudioPlayer } = require('expo-audio') as typeof import('expo-audio');
    const sources: Record<SoundCue, number> = {
      tap: require('../../assets/sounds/tap.wav'),
      correct: require('../../assets/sounds/correct.wav'),
      wrong: require('../../assets/sounds/wrong.wav'),
      reward: require('../../assets/sounds/reward.wav'),
    };
    const player = createAudioPlayer(sources[cue]) as PlayerLike;
    this.players[cue] = player;
    return player;
  }

  async playCue(cue: SoundCue): Promise<void> {
    try {
      const player = this.getPlayer(cue);
      await player.seekTo(0);
      player.play();
    } catch {
      // Sound is decoration; never let it interrupt play.
    }
  }

  async speak(text: string): Promise<void> {
    try {
      const Speech = require('expo-speech') as typeof import('expo-speech');
      Speech.stop();
      Speech.speak(text, { rate: 0.9, pitch: 1.1 });
    } catch {
      // Narration is optional.
    }
  }

  async stopSpeaking(): Promise<void> {
    try {
      (require('expo-speech') as typeof import('expo-speech')).stop();
    } catch {
      // ignore
    }
  }
}

let activeAudio: AudioService = new ExpoAudioService();

export function getAudioService(): AudioService {
  return activeAudio;
}

export function setAudioServiceForTesting(service: AudioService | null): void {
  activeAudio = service ?? new ExpoAudioService();
}
