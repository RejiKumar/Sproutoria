import { afterEach, describe, expect, it, jest } from '@jest/globals';

let mockConfigured = false;
let mockNativeRegistered = true;

jest.mock('@/config/env', () => ({
  env: {
    firebase: {
      apiKey: 'test-api-key',
      authDomain: 'wondersprout-759a5.firebaseapp.com',
      projectId: 'wondersprout-759a5',
      storageBucket: 'wondersprout-759a5.firebasestorage.app',
      messagingSenderId: 'test-sender',
      appId: 'test-app-id',
    },
  },
  isFirebaseConfigured: () => mockConfigured,
}));

jest.mock('@react-native-firebase/app', () => ({
  getApp: () => {
    if (!mockNativeRegistered) {
      throw new Error('No Firebase App registered');
    }
    return { name: '[DEFAULT]' };
  },
}));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ name: 'test-auth' })),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({ name: 'test-firestore' })),
}));

type FirebaseModule = {
  getFirebaseApp: () => { name: string } | null;
  getAuthOrNull: () => unknown;
  getFirestoreOrNull: () => unknown;
};

function loadFresh(): FirebaseModule {
  let loaded: FirebaseModule | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual('@/config/firebase') as FirebaseModule;
  });
  if (!loaded) throw new Error('failed to load @/config/firebase');
  return loaded;
}

describe('guarded single-backend firebase initializer', () => {
  afterEach(() => {
    mockConfigured = false;
    mockNativeRegistered = true;
  });

  it('returns null and never throws when required env config is missing', () => {
    mockConfigured = false;
    const { getFirebaseApp, getAuthOrNull, getFirestoreOrNull } = loadFresh();
    expect(getFirebaseApp()).toBeNull();
    expect(getAuthOrNull()).toBeNull();
    expect(getFirestoreOrNull()).toBeNull();
  });

  it('resolves the single production backend once configured and natively wired', () => {
    mockConfigured = true;
    const { getFirebaseApp, getAuthOrNull, getFirestoreOrNull } = loadFresh();
    expect(getFirebaseApp()).not.toBeNull();
    expect(getAuthOrNull()).not.toBeNull();
    expect(getFirestoreOrNull()).not.toBeNull();
  });

  it('stays null and never throws when the native app is not registered', () => {
    mockConfigured = true;
    mockNativeRegistered = false;
    const { getFirebaseApp, getAuthOrNull, getFirestoreOrNull } = loadFresh();
    expect(getFirebaseApp()).toBeNull();
    expect(getAuthOrNull()).toBeNull();
    expect(getFirestoreOrNull()).toBeNull();
  });
});
