import { initializeApp, type FirebaseApp } from 'firebase/app';

import { env, isFirebaseConfigured } from '@/config/env';

let app: FirebaseApp | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (app !== null) {
    return app;
  }
  if (!isFirebaseConfigured()) {
    return null;
  }
  if (!env.isQa) {
    return null;
  }
  app = initializeApp(env.firebase);
  return app;
}
