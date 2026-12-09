import { getApp, type FirebaseApp } from '@react-native-firebase/app';
import { getAuth, type Auth } from '@react-native-firebase/auth';
import { getFirestore, type Firestore } from '@react-native-firebase/firestore';

import { isFirebaseConfigured } from '@/config/env';

/**
 * WonderSprout uses exactly ONE Firebase backend — the production project —
 * for both QA and PROD builds (see environment-separation spec). Since Stage 12
 * the backend runs on the native @react-native-firebase modules, which read
 * their configuration from the bundled native file (android/app/google-services.json)
 * instead of JS env vars. The env manifest check is kept as a fail-safe so every
 * product handle stays null and the app runs without any network use when Firebase
 * is not configured.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) {
    return null;
  }
  try {
    return getApp();
  } catch {
    return null;
  }
}

export function getAuthOrNull(): Auth | null {
  if (!getFirebaseApp()) {
    return null;
  }
  try {
    return getAuth();
  } catch {
    return null;
  }
}

export function getFirestoreOrNull(): Firestore | null {
  if (!getFirebaseApp()) {
    return null;
  }
  try {
    return getFirestore();
  } catch {
    return null;
  }
}
