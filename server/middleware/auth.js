import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured and at least 32 characters long');
  }
  return secret;
}

export function signAuthToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
  return jwt.sign({ sub: String(user.id || user._id) }, secret, {
    algorithm: 'HS256',
    expiresIn,
  });
}

function sendUnauthorized(res) {
  res.set('WWW-Authenticate', 'Bearer');
  return res.status(401).json({ error: 'Authentication required' });
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    return sendUnauthorized(res);
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return sendUnauthorized(res);
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  } catch {
    return sendUnauthorized(res);
  }

  if (!payload?.sub) {
    return sendUnauthorized(res);
  }

  // let unexpected DB errors bubble to the centralized 500 error handler
  const user = await User.findById(payload.sub);
  if (!user) {
    return sendUnauthorized(res);
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  };
  return next();
}
