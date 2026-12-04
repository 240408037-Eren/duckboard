import express from 'express';
import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Issue from '../models/Issue.js';
import Room from '../models/Room.js';
import { handleDbError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { isRoomMember } from './issues.js';

const router = express.Router();
const MAX_PINNED_LINKS = 8;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// POST /api/rooms/:id/links - validate protocol & limit, then append pinned link
router.post('/:id/links', requireAuth, async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    if (room.links.length >= MAX_PINNED_LINKS) {
      return res.status(400).json({ error: `A room can have at most ${MAX_PINNED_LINKS} pinned links` });
    }

    const label = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';

    if (!label) {
      return res.status(400).json({ error: 'Link label is required' });
    }

    if (!isValidHttpUrl(url)) {
      return res.status(400).json({ error: 'Link URL must use http: or https:' });
    }

    room.links.push({ label, url });
    await room.save();

    return res.status(201).json({ links: room.links });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// DELETE /api/rooms/:id/links/:linkId - remove a pinned link for room members
router.delete('/:id/links/:linkId', requireAuth, async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.linkId)) {
      return res.status(400).json({ error: 'Invalid linkId format' });
    }

    const link = room.links.id(req.params.linkId);
    if (!link) {
      return res.status(404).json({ error: 'Pinned link not found' });
    }

    link.deleteOne();
    await room.save();

    return res.json({ links: room.links });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// DELETE /api/rooms/:id - owner only cascade delete of comments, issues, and room
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (String(room.ownerId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Only the room owner can delete this room' });
    }

    const issues = await Issue.find({ roomId: room._id }).select('_id');
    const issueIds = issues.map((issue) => issue._id);
    if (issueIds.length > 0) {
      await Comment.deleteMany({ issueId: { $in: issueIds } });
    }

    await Issue.deleteMany({ roomId: room._id });
    await Room.deleteOne({ _id: room._id });

    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
