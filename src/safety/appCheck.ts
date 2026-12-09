export interface AppCheckProvider {
  readonly available: boolean;
  getToken(): Promise<string | 'unavailable'>;
}

export class NoopAppCheck implements AppCheckProvider {
  readonly available = false;

  async getToken(): Promise<'unavailable'> {
    return 'unavailable';
  }
}

export function createAppCheckProvider(): AppCheckProvider {
  if (process.env.EXPO_PUBLIC_APP_CHECK_ENABLED === 'true') {
    // Real Play Integrity validation is added behind this seam in a credentialed release.
  }
  return new NoopAppCheck();
}

let activeAppCheck: AppCheckProvider = createAppCheckProvider();

export function getAppCheckProvider(): AppCheckProvider {
  return activeAppCheck;
}

export function setAppCheckProviderForTesting(provider: AppCheckProvider | null): void {
  activeAppCheck = provider ?? createAppCheckProvider();
}
