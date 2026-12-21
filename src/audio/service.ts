/* eslint-disable @typescript-eslint/no-require-imports -- native modules are required lazily on purpose */
export type SoundCue = 'tap' | 'correct' | 'wrong' | 'reward';

export interface AudioService {
  /** Plays a short UI sound effect. Never throws; failures are swallowed. */
  playCue(cue: SoundCue): Promise<void>;
  /** Reads text aloud, replacing anything currently being spoken. */
  speak(text: string): Promise<void>;
  stopSpeaking(): Promise<void>;
  /** Reads text after whatever is being spoken finishes, without cutting it off. */
  speakQueued?(text: string): Promise<void>;
  /** Resolves once the current read-aloud has finished (or after a safety cap). */
  whenIdle?(): Promise<void>;
  isSpeaking?(): boolean;
}

const IDLE_CAP_MS = 6000;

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
  private speaking = 0;
  private idleWaiters: (() => void)[] = [];

  private markDone = (): void => {
    this.speaking = Math.max(0, this.speaking - 1);
    if (this.speaking === 0) {
      const waiters = this.idleWaiters;
      this.idleWaiters = [];
      waiters.forEach((resolve) => resolve());
    }
  };

  private begin(text: string): void {
    const Speech = require('expo-speech') as typeof import('expo-speech');
    this.speaking += 1;
    let finished = false;
    const done = () => {
      if (!finished) {
        finished = true;
        this.markDone();
      }
    };
    Speech.speak(text, {
      rate: 0.9,
      pitch: 1.1,
      onDone: done,
      onStopped: done,
      onError: done,
    });
  }

  async speakQueued(text: string): Promise<void> {
    try {
      this.begin(text);
    } catch {
      // Narration is optional.
    }
  }

  isSpeaking(): boolean {
    return this.speaking > 0;
  }

  whenIdle(): Promise<void> {
    if (this.speaking === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, IDLE_CAP_MS);
      this.idleWaiters.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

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
      this.begin(text);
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
