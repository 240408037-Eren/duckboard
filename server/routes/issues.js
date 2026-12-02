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

const EDITABLE_ISSUE_FIELDS = ['title', 'description', 'status', 'tag', 'blocked', 'assigneeId'];

async function findIssueAndRoom(issueId, { populateRoomMembers = false } = {}) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    return { errorStatus: 404, errorMessage: 'Issue not found' };
  }

  const roomQuery = Room.findById(issue.roomId);
  if (populateRoomMembers) {
    roomQuery.populate('members', 'name email avatar');
  }
  const room = await roomQuery;
  if (!room) {
    return { errorStatus: 404, errorMessage: 'Room not found' };
  }

  return { issue, room };
}

// GET /api/issues/:id - fetch issue details and populated comment thread
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id, {
      populateRoomMembers: true,
    });
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    await issue.populate([
      { path: 'assigneeId', select: 'name email avatar' },
      { path: 'createdBy', select: 'name email avatar' },
    ]);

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

// PATCH /api/issues/:id - update whitelisted fields and auto-clear blocked when Done
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id);
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const body = req.body || {};

    if (Object.prototype.hasOwnProperty.call(body, 'assigneeId')) {
      const nextAssignee = body.assigneeId;
      if (nextAssignee === null || nextAssignee === '') {
        issue.assigneeId = null;
      } else if (!isRoomMember(room, nextAssignee)) {
        return res.status(400).json({ error: 'Assignee must be a member of the room' });
      } else {
        issue.assigneeId = nextAssignee;
      }
    }

    for (const field of EDITABLE_ISSUE_FIELDS) {
      if (field === 'assigneeId') continue;
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        issue[field] = body[field];
      }
    }

    if (issue.status === 'Done') {
      issue.blocked = false;
    }

    await issue.save();
    await issue.populate([
      { path: 'assigneeId', select: 'name email avatar' },
      { path: 'createdBy', select: 'name email avatar' },
    ]);

    return res.json({ issue });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// DELETE /api/issues/:id - creator or room owner cascade-deletes comments then issue
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id);
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }

    const isCreator = String(issue.createdBy) === String(req.user.id);
    const isOwner = String(room.ownerId) === String(req.user.id);
    if (!isCreator && !isOwner) {
      return res.status(403).json({ error: 'Only the issue creator or room owner can delete this issue' });
    }

    await Comment.deleteMany({ issueId: issue._id });
    await Issue.deleteOne({ _id: issue._id });

    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// POST /api/issues/:id/comments - append a comment from a room member
router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id);
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const comment = new Comment({
      issueId: issue._id,
      authorId: req.user.id,
      text: req.body?.text,
    });
    await comment.save();
    await comment.populate('authorId', 'name email avatar');

    return res.status(201).json({ comment });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
