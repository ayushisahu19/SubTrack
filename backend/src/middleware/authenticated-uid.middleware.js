function requireAuthenticatedUid(req, res, next) {
  const uid = req.user && req.user.uid;

  if (typeof uid !== 'string' || uid.trim().length === 0) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  req.authenticatedUid = uid.trim();
  return next();
}

module.exports = requireAuthenticatedUid;
