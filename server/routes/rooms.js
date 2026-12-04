import express from 'express';
import crypto from 'node:crypto';
import Room from '../models/Room.js';
import Issue from '../models/Issue.js';
import { handleDbError } from '../middleware/errorHandler.js';

const router = express.Router();

// Temporary local auth guard until ../middleware/auth.js lands on main.
// Expects req.user = { id, name, email, avatar } from upstream auth middleware,
// or falls back to x-user-id header during isolated local testing.
function requireAuth(req, res, next) {
  if (req.user?.id) {
    return next();
  }

  const headerUserId = req.headers['x-user-id'];
  if (typeof headerUserId === 'string' && headerUserId.trim()) {
    req.user = {
      id: headerUserId.trim(),
      name: 'Local Duck',
      email: 'local@duckboard.dev',
      avatar: 'shades',
    };
    return next();
  }

  return res.status(401).json({ error: 'Authentication required' });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isRoomMember(room, userId) {
  const target = String(userId);
  return room.members.some((member) => {
    const memberId = member?._id ?? member?.id ?? member;
    return String(memberId) === target;
  });
}

async function generateUniqueJoinCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const digits = crypto.randomInt(1000, 10000);
    const candidate = `DUCK-${digits}`;
    const existing = await Room.exists({ joinCode: candidate });
    if (!existing) {
      return candidate;
    }
  }
  const err = new Error('Could not generate a unique join code');
  err.status = 500;
  throw err;
}

async function loadAuthorizedRoom(roomId, userId, res, { populateMembers = false } = {}) {
  let query = Room.findById(roomId);
  if (populateMembers) {
    query = query.populate('members', '-passwordHash');
  }

  const room = await query;
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return null;
  }

  if (!isRoomMember(room, userId)) {
    res.status(403).json({ error: 'You are not a member of this room' });
    return null;
  }

  return room;
}

router.use(requireAuth);

// GET /api/rooms - list rooms where req.user.id is in members
router.get('/', async (req, res, next) => {
  try {
    const rooms = await Room.find({ members: req.user.id })
      .populate('members', '-passwordHash')
      .sort({ updatedAt: -1 });
    return res.json({ rooms });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// POST /api/rooms - create a new room with auto-generated joinCode
router.post('/', async (req, res, next) => {
  try {
    const { title, deadline } = req.body ?? {};
    const joinCode = await generateUniqueJoinCode();

    const room = await Room.create({
      title,
      joinCode,
      deadline: deadline || null,
      ownerId: req.user.id,
      members: [req.user.id],
    });

    await room.populate('members', '-passwordHash');
    return res.status(201).json({ room });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// GET /api/rooms/:id - fetch room details for members
router.get('/:id', async (req, res, next) => {
  try {
    const room = await loadAuthorizedRoom(req.params.id, req.user.id, res, {
      populateMembers: true,
    });
    if (!room) return;
    return res.json({ room });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// PATCH /api/rooms/:id - owner-only update for title, deadline, or joinCode regeneration
router.patch('/:id', async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (String(room.ownerId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Only the room owner can update this room' });
    }

    const { title, deadline, regenerateCode } = req.body ?? {};
    if (title !== undefined) {
      room.title = title;
    }
    if (deadline !== undefined) {
      room.deadline = deadline || null;
    }
    if (regenerateCode === true) {
      room.joinCode = await generateUniqueJoinCode();
    }

    await room.save();
    await room.populate('members', '-passwordHash');
    return res.json({ room });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// GET /api/rooms/:id/issues - list room issues with optional ?q=, ?tag=, ?blocked=true
router.get('/:id/issues', async (req, res, next) => {
  try {
    const room = await loadAuthorizedRoom(req.params.id, req.user.id, res);
    if (!room) return;

    const filter = { roomId: room._id };
    const { q, tag, blocked } = req.query;

    if (typeof q === 'string' && q.trim()) {
      filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
    }
    if (typeof tag === 'string' && tag.trim()) {
      filter.tag = tag.trim();
    }
    if (blocked === 'true') {
      filter.blocked = true;
    }

    const issues = await Issue.find(filter)
      .populate('assigneeId', '-passwordHash')
      .populate('createdBy', '-passwordHash')
      .sort({ createdAt: -1 });

    return res.json({ issues });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// POST /api/rooms/:id/issues - create a new issue inside the room
router.post('/:id/issues', async (req, res, next) => {
  try {
    const room = await loadAuthorizedRoom(req.params.id, req.user.id, res);
    if (!room) return;

    const { title, description, status, tag, blocked, assigneeId } = req.body ?? {};
    const issue = await Issue.create({
      roomId: room._id,
      title,
      description,
      status,
      tag,
      blocked,
      assigneeId: assigneeId || null,
      createdBy: req.user.id,
    });

    await issue.populate('assigneeId', '-passwordHash');
    await issue.populate('createdBy', '-passwordHash');
    return res.status(201).json({ issue });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
