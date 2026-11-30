const jwt = require('jsonwebtoken');

/**
 * Express middleware that protects private routes.
 * Expects: Authorization: Bearer <token>
 */
function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me');
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/** Verify a JWT and return the payload (used for WebSocket handshakes). */
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me');
}

module.exports = { authRequired, verifyToken };
