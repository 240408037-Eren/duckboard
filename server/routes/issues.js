import express from 'express';
import Comment from '../models/Comment.js';
import Issue from '../models/Issue.js';
import Room from '../models/Room.js';
import { handleDbError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

export function isRoomMember(room, userId) {
  return Array.isArray(room?.members) && room.members.some((m) => String(m._id || m) === String(userId));
}

const EDITABLE_ISSUE_FIELDS = [
  'title',
  'description',
  'status',
  'tag',
  'tags',
  'priority',
  'blocked',
  'blockerNote',
  'blockedBy',
  'checklist',
  'assignees',
];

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
      { path: 'assignees', select: 'name email avatar' },
      { path: 'blockedBy', select: 'title status' },
      { path: 'createdBy', select: 'name email avatar' },
    ]);

    const [comments, roomIssues] = await Promise.all([
      Comment.find({ issueId: issue._id })
        .sort({ createdAt: 1 })
        .populate('authorId', 'name email avatar'),
      Issue.find({ roomId: room._id })
        .select('title status')
        .sort({ createdAt: -1 }),
    ]);

    return res.json({
      issue,
      comments,
      roomIssues,
      room: {
        id: room.id,
        title: room.title,
        joinCode: room.joinCode,
        tags: room.tags || [],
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

    if (Object.prototype.hasOwnProperty.call(body, 'assignees')) {
      if (!Array.isArray(body.assignees)) {
        return res.status(400).json({ error: 'assignees must be an array of user IDs' });
      }
      const uniqueIds = [...new Set(body.assignees.map((id) => String(id)).filter(Boolean))];
      for (const id of uniqueIds) {
        if (!isRoomMember(room, id)) {
          return res.status(400).json({ error: 'All assignees must be members of the room' });
        }
      }
      issue.assignees = uniqueIds;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'blockedBy')) {
      const nextBlockedBy = body.blockedBy;
      if (!nextBlockedBy) {
        issue.blockedBy = null;
      } else {
        if (String(nextBlockedBy) === String(issue._id)) {
          return res.status(400).json({ error: 'An issue cannot be blocked by itself' });
        }
        const prereq = await Issue.findOne({ _id: nextBlockedBy, roomId: issue.roomId });
        if (!prereq) {
          return res.status(400).json({ error: 'Blocking task must belong to the same room' });
        }
        if (prereq.status === 'Done') {
          return res.status(400).json({ error: 'Cannot be blocked by a task that is already Done' });
        }

        // walk dependency chain to prevent circular A -> B -> A cycles
        const visited = new Set([String(issue._id)]);
        let cursor = prereq;
        let hops = 0;
        while (cursor && cursor.blockedBy && hops < 25) {
          const nextId = String(cursor.blockedBy);
          if (visited.has(nextId)) {
            return res.status(400).json({ error: 'Circular blocker dependency is not allowed' });
          }
          visited.add(nextId);
          cursor = await Issue.findById(nextId).select('blockedBy');
          hops += 1;
        }

        issue.blockedBy = prereq._id;
        issue.blocked = true;
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, 'tags')) {
      if (!Array.isArray(body.tags)) {
        return res.status(400).json({ error: 'tags must be an array of strings' });
      }
      const uniqueTags = [];
      for (const raw of body.tags) {
        if (typeof raw !== 'string') continue;
        const t = raw.trim();
        if (t && !uniqueTags.some((x) => x.toLowerCase() === t.toLowerCase())) {
          uniqueTags.push(t);
        }
      }
      issue.tags = uniqueTags;
      issue.tag = uniqueTags[0] || '';
    } else if (Object.prototype.hasOwnProperty.call(body, 'tag')) {
      const cleanTag = typeof body.tag === 'string' ? body.tag.trim() : '';
      issue.tag = cleanTag;
      issue.tags = cleanTag ? [cleanTag] : [];
    }

    for (const field of EDITABLE_ISSUE_FIELDS) {
      if (field === 'assignees' || field === 'blockedBy' || field === 'tag' || field === 'tags') {
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        issue[field] = body[field];
      }
    }

    if (issue.status === 'Done') {
      issue.blocked = false;
      issue.blockerNote = '';
      issue.blockedBy = null;
    } else if (!issue.blocked) {
      issue.blockerNote = '';
      issue.blockedBy = null;
    }

    await issue.save();

    let unblockedCount = 0;
    if (issue.status === 'Done') {
      const unblockRes = await Issue.updateMany(
        { roomId: issue.roomId, blockedBy: issue._id },
        { $set: { blockedBy: null, blocked: false, blockerNote: '' } }
      );
      unblockedCount = unblockRes.modifiedCount || 0;
    }

    await issue.populate([
      { path: 'assignees', select: 'name email avatar' },
      { path: 'blockedBy', select: 'title status' },
      { path: 'createdBy', select: 'name email avatar' },
    ]);

    const commentCount = await Comment.countDocuments({ issueId: issue._id });
    const json = issue.toJSON();
    json.commentCount = commentCount;

    return res.json({ issue: json, unblockedCount });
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

    await Promise.all([
      Comment.deleteMany({ issueId: issue._id }),
      Issue.updateMany(
        { roomId: issue.roomId, blockedBy: issue._id },
        { $set: { blockedBy: null, blocked: false, blockerNote: '' } }
      ),
      Issue.deleteOne({ _id: issue._id }),
    ]);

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

// PATCH /api/issues/:id/comments/:commentId - author edits comment text
router.patch('/:id/comments/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id);
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }
    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const comment = await Comment.findOne({ _id: req.params.commentId, issueId: issue._id });
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (String(comment.authorId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Only the comment author can edit this comment' });
    }

    comment.text = req.body?.text;
    await comment.save();
    await comment.populate('authorId', 'name email avatar');
    return res.json({ comment });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// DELETE /api/issues/:id/comments/:commentId - author or room owner deletes comment
router.delete('/:id/comments/:commentId', requireAuth, async (req, res, next) => {
  try {
    const { issue, room, errorStatus, errorMessage } = await findIssueAndRoom(req.params.id);
    if (errorStatus) {
      return res.status(errorStatus).json({ error: errorMessage });
    }
    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const comment = await Comment.findOne({ _id: req.params.commentId, issueId: issue._id });
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const isAuthor = String(comment.authorId) === String(req.user.id);
    const isOwner = String(room.ownerId) === String(req.user.id);
    if (!isAuthor && !isOwner) {
      return res.status(403).json({ error: 'Only the author or room owner can delete this comment' });
    }

    await comment.deleteOne();
    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
