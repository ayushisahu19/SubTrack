const { getFirebaseAuth } = require('../config/firebase-admin');

const invalidTokenCodes = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/invalid-id-token',
  'auth/user-disabled',
  'auth/user-not-found',
]);

async function requireAuthenticatedUid(req, res, next) {
  const authorization = req.get('authorization');
  const match =
    typeof authorization === 'string' &&
    authorization.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decodedToken = await getFirebaseAuth().verifyIdToken(match[1]);
    if (typeof decodedToken.uid !== 'string' || !decodedToken.uid.trim()) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    req.user = decodedToken;
    req.authenticatedUid = decodedToken.uid;
    return next();
  } catch (error) {
    if (invalidTokenCodes.has(error.code)) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }
    return next(error);
  }
}

module.exports = requireAuthenticatedUid;
