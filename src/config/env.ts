export type AppEnvironment = 'qa' | 'prod';
export type GoogleSignInConfig = { enabled: boolean; clientId: string };

export const APP_ENV_LABELS: Record<AppEnvironment, string> = {
  qa: 'QA',
  prod: 'PROD',
};

export function resolveAppEnvironment(value: string | undefined): AppEnvironment {
  return value === 'prod' ? 'prod' : 'qa';
}

export function envLabel(appEnv: AppEnvironment): string {
  return APP_ENV_LABELS[appEnv];
}

const appEnv: AppEnvironment = resolveAppEnvironment(process.env.EXPO_PUBLIC_APP_ENV);

export const env = {
  appEnv,
  isProd: appEnv === 'prod',
  isQa: appEnv === 'qa',
  analyticsEnabled: process.env.EXPO_PUBLIC_ANALYTICS_ENABLED === 'true',
  googleSignIn: {
    enabled: Boolean(process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID),
    clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '',
  },
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  },
} as const;

export function isFirebaseConfigured(): boolean {
  return Boolean(env.firebase.apiKey && env.firebase.projectId && env.firebase.appId);
}
