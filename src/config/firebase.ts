import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { type Auth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

import { env, isFirebaseConfigured } from '@/config/env';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

/**
 * WonderSprout uses exactly ONE Firebase backend — the production project —
 * for both QA and PROD builds (see environment-separation spec). The app
 * initializes Firebase only when the shared manifest is present; otherwise
 * every product handle stays null and the app runs without any network use.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (app !== null) {
    return app;
  }
  if (!isFirebaseConfigured()) {
    return null;
  }
  app = initializeApp(env.firebase);
  return app;
}

export function getAuthOrNull(): Auth | null {
  const current = getFirebaseApp();
  if (current === null) {
    return null;
  }
  if (auth === null) {
    auth = initializeAuth(current, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  }
  return auth;
}

export function getFirestoreOrNull(): Firestore | null {
  const current = getFirebaseApp();
  if (current === null) {
    return null;
  }
  if (db === null) {
    db = getFirestore(current);
  }
  return db;
}
