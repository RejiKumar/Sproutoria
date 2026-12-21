jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => {
    throw new Error(
      'expo-sqlite is not available in unit tests; inject a fake SqlDatabase via makeInMemoryDb instead',
    );
  }),
}));

require('react-native-reanimated').setUpTests();

jest.mock('@react-native-firebase/app', () => {
  const defaultApp = { name: '[DEFAULT]' };
  return {
    getApp: jest.fn(() => defaultApp),
    getApps: jest.fn(() => [defaultApp]),
    initializeApp: jest.fn(async () => defaultApp),
    deleteApp: jest.fn(async () => undefined),
  };
});

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: null })),
  initializeAuth: jest.fn(() => ({ currentUser: null })),
  onAuthStateChanged: jest.fn(() => () => undefined),
  createUserWithEmailAndPassword: jest.fn(async () => ({ user: {} })),
  signInWithEmailAndPassword: jest.fn(async () => ({ user: {} })),
  signInWithCredential: jest.fn(async () => ({ user: {} })),
  signOut: jest.fn(async () => undefined),
  GoogleAuthProvider: { credential: jest.fn(() => ({ providerId: 'google.com' })) },
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({ name: 'test-firestore' })),
  collection: jest.fn((db, ...segments) => ({ __isCollection: true, segments, db })),
  doc: jest.fn((refOrDb, ...segments) => ({ __isDoc: true, refOrDb, segments })),
  getDoc: jest.fn(async () => ({ exists: () => false })),
  getDocFromCache: jest.fn(async () => ({ exists: () => false })),
  getDocs: jest.fn(async () => ({ docs: [] })),
  getDocsFromCache: jest.fn(async () => ({ docs: [] })),
  setDoc: jest.fn(async () => undefined),
  deleteDoc: jest.fn(async () => undefined),
  query: jest.fn((ref) => ref),
}));

jest.mock('@shopify/react-native-skia', () => {
  const Shallow = ({ children }) => children;
  const NullRenderer = () => null;
  return {
    Canvas: Shallow,
    Group: Shallow,
    Circle: NullRenderer,
    Paint: NullRenderer,
    Path: NullRenderer,
    Rect: Shallow,
    LinearGradient: NullRenderer,
    RadialGradient: NullRenderer,
    RoundedRect: NullRenderer,
    vec: jest.fn((x, y) => ({ x, y })),
    Skia: {
      Path: {
        Make: jest.fn(() => ({
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          cubicTo: jest.fn(),
          close: jest.fn(),
          addCircle: jest.fn(),
          addArc: jest.fn(),
          addRRect: jest.fn(),
        })),
      },
      Color: jest.fn((color) => color),
    },
  };
});

jest.mock('@rive-app/react-native', () => {
  const NullRenderer = () => null;
  return {
    useRiveFile: jest.fn(() => ({ riveFile: { mocked: true }, isLoading: false, error: null })),
    RiveView: jest.fn((props) => NullRenderer(props)),
    Fit: { Contain: 'contain', Cover: 'cover' },
    Alignment: { Center: 'center' },
  };
});

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ seekTo: jest.fn(async () => undefined), play: jest.fn() })),
}));

jest.mock('expo-speech', () => ({
  speak: jest.fn((_text, options) => options && options.onDone && options.onDone()),
  stop: jest.fn(),
}));
