import express from 'express';
import Comment from '../models/Comment.js';
import Issue from '../models/Issue.js';
import Room from '../models/Room.js';
import { handleDbError } from '../middleware/errorHandler.js';

const router = express.Router();

// Temporary local guard until Package A's server/middleware/auth.js lands on main.
export function requireAuth(req, res, next) {
  if (req.user?.id) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length === 3) {
      try {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        const id = payload.id || payload.sub || payload.userId;
        if (id) {
          req.user = {
            id: String(id),
            name: payload.name || '',
            email: payload.email || '',
            avatar: payload.avatar || 'shades',
          };
          return next();
        }
      } catch {
        return res.status(401).json({ error: 'Invalid authentication token' });
      }
    }
  }

  return res.status(401).json({ error: 'Authentication required' });
}

export function isRoomMember(room, userId) {
  return Array.isArray(room?.members) && room.members.some((m) => String(m._id || m) === String(userId));
}

// GET /api/issues/:id - fetch issue details and populated comment thread
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('assigneeId', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    const room = await Room.findById(issue.roomId).populate('members', 'name email avatar');
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const comments = await Comment.find({ issueId: issue._id })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name email avatar');

    return res.json({
      issue,
      comments,
      room: {
        id: room.id,
        title: room.title,
        ownerId: String(room.ownerId),
        members: room.members,
      },
    });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
