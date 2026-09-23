import { afterEach, describe, expect, it, jest } from '@jest/globals';

let mockAppEnv: 'qa' | 'prod' = 'qa';
let mockConfigured = false;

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
    get isQa() {
      return mockAppEnv === 'qa';
    },
  },
  isFirebaseConfigured: () => mockConfigured,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({ name: 'test-firebase-app' })),
}));

jest.mock('firebase/auth', () => ({
  initializeAuth: jest.fn(() => ({ name: 'test-auth' })),
  getReactNativePersistence: jest.fn(() => ({ __persistence: true })),
}));

jest.mock('firebase/firestore', () => ({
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
    mockAppEnv = 'qa';
    mockConfigured = false;
  });

  it('returns null and never throws when required config is missing', () => {
    mockConfigured = false;
    const { getFirebaseApp, getAuthOrNull, getFirestoreOrNull } = loadFresh();
    expect(getFirebaseApp()).toBeNull();
    expect(getAuthOrNull()).toBeNull();
    expect(getFirestoreOrNull()).toBeNull();
  });

  it('resolves the single production backend for a QA label', () => {
    mockConfigured = true;
    mockAppEnv = 'qa';
    const { getFirebaseApp } = loadFresh();
    expect(getFirebaseApp()).not.toBeNull();
  });

  it('resolves the single production backend for a PROD label too', () => {
    mockConfigured = true;
    mockAppEnv = 'prod';
    const { getFirebaseApp } = loadFresh();
    expect(getFirebaseApp()).not.toBeNull();
  });
});
