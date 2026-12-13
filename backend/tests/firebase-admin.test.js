const mockCredential = { type: 'service-account' };
const mockFirebaseApp = { name: '[DEFAULT]' };
const mockFirebaseAuth = { verifyIdToken: jest.fn() };

jest.mock('firebase-admin', () => ({
  apps: [],
  app: jest.fn(),
  auth: jest.fn(),
  credential: { cert: jest.fn() },
  initializeApp: jest.fn(),
}));

const admin = require('firebase-admin');
const { getFirebaseAuth } = require('../src/config/firebase-admin');

const environmentKeys = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];
const originalEnvironment = Object.fromEntries(
  environmentKeys.map((key) => [key, process.env[key]]),
);

beforeEach(() => {
  jest.clearAllMocks();
  admin.apps.length = 0;
  admin.credential.cert.mockReturnValue(mockCredential);
  admin.initializeApp.mockReturnValue(mockFirebaseApp);
  admin.auth.mockReturnValue(mockFirebaseAuth);
  process.env.FIREBASE_PROJECT_ID = 'subtrack-test';
  process.env.FIREBASE_CLIENT_EMAIL = 'firebase-admin@example.test';
  process.env.FIREBASE_PRIVATE_KEY = 'line-one\\nline-two';
});

afterAll(() => {
  for (const key of environmentKeys) {
    if (originalEnvironment[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnvironment[key];
    }
  }
});

describe('Firebase Admin configuration', () => {
  it('initializes with environment credentials and expands private-key newlines', () => {
    expect(getFirebaseAuth()).toBe(mockFirebaseAuth);
    expect(admin.credential.cert).toHaveBeenCalledWith({
      projectId: 'subtrack-test',
      clientEmail: 'firebase-admin@example.test',
      privateKey: 'line-one\nline-two',
    });
    expect(admin.initializeApp).toHaveBeenCalledWith({
      credential: mockCredential,
      projectId: 'subtrack-test',
    });
    expect(admin.auth).toHaveBeenCalledWith(mockFirebaseApp);
  });

  it('fails clearly when a required credential is missing', () => {
    delete process.env.FIREBASE_PRIVATE_KEY;

    expect(() => getFirebaseAuth()).toThrow(
      'Firebase Admin credentials are not configured',
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });
});
