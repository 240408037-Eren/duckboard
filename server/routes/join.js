import express from 'express';
import Room from '../models/Room.js';
import Issue from '../models/Issue.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function normalizeJoinCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (/^\d{4}$/.test(clean)) return `DUCK-${clean}`;
  if (/^DUCK\d{4}$/.test(clean)) return `DUCK-${clean.slice(4)}`;
  return clean;
}

// GET /api/rooms/join/:code (public preview of room title)
router.get('/join/:code', async (req, res) => {
  const code = normalizeJoinCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: 'Join code is required' });
  }

  const room = await Room.findOne({ joinCode: code }).select('title joinCode');
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  return res.json({
    id: room.id,
    title: room.title,
    joinCode: room.joinCode,
  });
});

// POST /api/rooms/join/:code (authenticated user joins room)
router.post('/join/:code', requireAuth, async (req, res) => {
  const code = normalizeJoinCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: 'Join code is required' });
  }

  const room = await Room.findOneAndUpdate(
    { joinCode: code },
    { $addToSet: { members: req.user.id } },
    { returnDocument: 'after' }
  );

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  return res.json(room);
});

// GET /api/issues/assigned (assigned issues for signed-in user's /profile)
export async function getAssignedIssues(req, res) {
  const issues = await Issue.find({ assignees: req.user.id })
    .populate('roomId', 'title joinCode')
    .sort({ updatedAt: -1 });
  return res.json(issues);
}

export default router;
