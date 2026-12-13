const {
  cert,
  getApps,
  initializeApp,
} = require('firebase-admin/app');

let firebaseApp;

async function getFirebaseAdminAuth() {
  if (!firebaseApp) {
    firebaseApp = getApps()[0];

    if (!firebaseApp) {
      const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
      const missing = [
        ['FIREBASE_ADMIN_PROJECT_ID', projectId],
        ['FIREBASE_ADMIN_CLIENT_EMAIL', clientEmail],
        ['FIREBASE_ADMIN_PRIVATE_KEY', privateKey],
      ]
        .filter(([, value]) => !value)
        .map(([name]) => name);

      if (missing.length > 0) {
        const error = new Error(
          `Missing Firebase Admin configuration: ${missing.join(', ')}`,
        );
        error.code = 'FIREBASE_ADMIN_CONFIG_MISSING';
        throw error;
      }

      try {
        firebaseApp = initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey: privateKey.replace(/\\n/g, '\n'),
          }),
        });
      } catch {
        const error = new Error('Firebase Admin could not be initialized');
        error.code = 'FIREBASE_ADMIN_INIT_FAILED';
        throw error;
      }
    }
  }

  const { getAuth } = await import('firebase-admin/auth');
  return getAuth(firebaseApp);
}

async function verifyFirebaseIdToken(token) {
  const auth = await getFirebaseAdminAuth();
  return auth.verifyIdToken(token);
}

module.exports = { verifyFirebaseIdToken };
