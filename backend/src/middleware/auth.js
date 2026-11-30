const jwt = require('jsonwebtoken');

// A real secret is mandatory in production; the fallback is for local development only.
function getSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET !== '<your-long-random-secret-here>') return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  return 'dev-secret-change-me';
}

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
    const payload = jwt.verify(token, getSecret());
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/** Verify a JWT and return the payload (used for WebSocket handshakes). */
function verifyToken(token) {
  return jwt.verify(token, getSecret());
}

module.exports = { authRequired, verifyToken, getSecret };
