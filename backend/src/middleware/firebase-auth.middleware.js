const { verifyFirebaseIdToken } = require('../config/firebase-admin');

const INVALID_TOKEN_CODES = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/invalid-argument',
  'auth/invalid-id-token',
  'auth/user-disabled',
  'auth/user-not-found',
]);

async function requireFirebaseUser(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decodedToken = await verifyFirebaseIdToken(match[1]);
    if (
      !decodedToken ||
      typeof decodedToken.uid !== 'string' ||
      decodedToken.uid.trim().length === 0
    ) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    req.user = { uid: decodedToken.uid };
    return next();
  } catch (error) {
    if (
      error.code === 'FIREBASE_ADMIN_CONFIG_MISSING' ||
      error.code === 'FIREBASE_ADMIN_INIT_FAILED'
    ) {
      return res.status(500).json({
        error: 'Firebase authentication is not configured on the server',
      });
    }

    if (INVALID_TOKEN_CODES.has(error.code)) {
      return res
        .status(401)
        .json({ error: 'Invalid or expired authentication token' });
    }

    return res
      .status(503)
      .json({ error: 'Firebase authentication is temporarily unavailable' });
  }
}

module.exports = requireFirebaseUser;
