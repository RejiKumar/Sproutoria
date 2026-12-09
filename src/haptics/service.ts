export type HapticNotificationType = 'success' | 'warning' | 'error';
export type HapticStyle = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';

export interface HapticsService {
  readonly available: boolean;
  notification(type: HapticNotificationType): Promise<void>;
  impact(style: HapticStyle): Promise<void>;
  selection(): Promise<void>;
}

export class NoopHapticsService implements HapticsService {
  readonly available = false;

  async notification(_type: HapticNotificationType): Promise<void> {}

  async impact(_style: HapticStyle): Promise<void> {}

  async selection(): Promise<void> {}
}

export function createHapticsService(): HapticsService {
  if (process.env.EXPO_PUBLIC_HAPTICS_ENABLED === 'true') {
    // Real expo-haptics wiring requires a native module + credentialed release;
    // still inert this stage.
  }
  return new NoopHapticsService();
}

let activeHaptics: HapticsService = createHapticsService();

export function getHapticsService(): HapticsService {
  return activeHaptics;
}

export function setHapticsServiceForTesting(service: HapticsService | null): void {
  activeHaptics = service ?? createHapticsService();
}
