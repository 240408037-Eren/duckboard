import express from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { handleDbError } from '../middleware/errorHandler.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = express.Router();
const BCRYPT_ROUNDS = 12;

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return 'Password must be at most 72 bytes';
  }
  return null;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const body = req.body || {};
    if (typeof body.name !== 'string' || typeof body.email !== 'string') {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const passwordErr = validatePassword(body.password);
    if (passwordErr) {
      return res.status(400).json({ error: passwordErr });
    }

    const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
    const created = await User.create({
      name: body.name,
      email: body.email,
      passwordHash,
      avatar: body.avatar,
    });

    const token = signAuthToken(created);
    return res.status(201).json({ token, user: created });
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const body = req.body || {};
  if (typeof body.email !== 'string' || typeof body.password !== 'string' || !body.email.trim() || !body.password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email: body.email.trim().toLowerCase() }).select('+passwordHash');
  const valid = user ? await bcrypt.compare(body.password, user.passwordHash) : false;

  if (!user || !valid) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signAuthToken(user);
  return res.json({ token, user });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ error: 'Authentication required' });
  }
  return res.json(user);
});

// PATCH /api/auth/me
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ error: 'Authentication required' });
    }

    const body = req.body || {};
    if (Object.hasOwn(body, 'name')) user.name = body.name;
    if (Object.hasOwn(body, 'avatar')) user.avatar = body.avatar;

    await user.save();
    return res.json(user);
  } catch (err) {
    if (handleDbError(err, res)) return;
    throw err;
  }
});

export default router;
