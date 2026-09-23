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

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({ name: 'test-firebase-app' })),
}));

type FirebaseModule = {
  getFirebaseApp: () => unknown;
};

function loadFresh(): FirebaseModule {
  let loaded: FirebaseModule | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual('@/config/firebase') as FirebaseModule;
  });
  if (!loaded) throw new Error('failed to load @/config/firebase');
  return loaded;
}

describe('guarded firebase initializer', () => {
  afterEach(() => {
    mockAppEnv = 'qa';
    mockConfigured = false;
  });

  it('returns null and never throws when required config is missing', () => {
    mockConfigured = false;
    const { getFirebaseApp } = loadFresh();
    expect(getFirebaseApp()).toBeNull();
  });

  it('returns an app handle when required config is present and the env is QA', () => {
    mockConfigured = true;
    mockAppEnv = 'qa';
    const { getFirebaseApp } = loadFresh();
    expect(getFirebaseApp()).not.toBeNull();
  });

  it('stays inert for a configured prod environment in stage 01 (prod backend deferred)', () => {
    mockConfigured = true;
    mockAppEnv = 'prod';
    const { getFirebaseApp } = loadFresh();
    expect(getFirebaseApp()).toBeNull();
  });
});
