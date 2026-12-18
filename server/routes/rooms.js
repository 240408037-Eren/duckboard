import express from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Room, { DEFAULT_ROOM_TAGS } from '../models/Room.js';
import Issue, { ISSUE_PRIORITIES } from '../models/Issue.js';
import Comment from '../models/Comment.js';
import { handleDbError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const PRIORITY_WEIGHT = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const ROOM_TEMPLATES = {
  'game-jam': {
    tags: ['Code', 'Art', 'Audio', 'Design', 'Build'],
    issues: [
      { title: 'Implement core movement & input', tag: 'Code', priority: 'High', status: 'In Progress' },
      { title: 'Create player & tilemap sprites', tag: 'Art', priority: 'High', status: 'To Do' },
      { title: 'Record jump & hit SFX', tag: 'Audio', priority: 'Medium', status: 'To Do' },
      { title: 'Export & test playable build', tag: 'Build', priority: 'Critical', status: 'To Do' },
    ],
  },
  hackathon: {
    tags: ['Frontend', 'Backend', 'Pitch', 'Design', 'Demo'],
    issues: [
      {
        title: 'Finalize MVP API & auth flow',
        tag: 'Backend',
        priority: 'Critical',
        status: 'In Progress',
      },
      { title: 'Connect main user flow in UI', tag: 'Frontend', priority: 'High', status: 'To Do' },
      {
        title: 'Submission Gate Checklist',
        tag: 'Pitch',
        priority: 'Critical',
        status: 'To Do',
        checklist: [
          { text: 'Public GitHub repo & README', done: false },
          { text: '2-minute demo video recorded', done: false },
          { text: 'Pitch deck slides ready', done: false },
        ],
      },
    ],
  },
  workshop: {
    tags: ['Setup', 'Code', 'Docs', 'Review'],
    issues: [
      { title: 'Verify local environment & repo clone', tag: 'Setup', priority: 'High', status: 'Done' },
      { title: 'Build core feature slice', tag: 'Code', priority: 'Medium', status: 'To Do' },
      { title: 'Write short notes & Q&A summary', tag: 'Docs', priority: 'Low', status: 'To Do' },
    ],
  },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isRoomMember(room, userId) {
  return Array.isArray(room.members) && room.members.some((m) => String(m._id || m) === String(userId));
}

async function generateUniqueJoinCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const num = crypto.randomInt(1000, 10000);
    const candidate = `DUCK-${num}`;
    const existing = await Room.exists({ joinCode: candidate });
    if (!existing) return candidate;
  }
  return `DUCK-${Date.now().toString().slice(-4)}`;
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

// GET /api/rooms - list rooms where req.user.id is in members + issueStats
router.get('/', async (req, res, next) => {
  try {
    const rooms = await Room.find({ members: req.user.id })
      .populate('members', '-passwordHash')
      .sort({ updatedAt: -1 });

    const roomIds = rooms.map((r) => r._id);
    const statsRows = roomIds.length
      ? await Issue.aggregate([
          { $match: { roomId: { $in: roomIds } } },
          {
            $group: {
              _id: '$roomId',
              total: { $sum: 1 },
              done: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
              blocked: { $sum: { $cond: ['$blocked', 1, 0] } },
            },
          },
        ])
      : [];

    const statsMap = new Map(
      statsRows.map((row) => [
        String(row._id),
        { total: row.total, done: row.done, blocked: row.blocked },
      ])
    );

    const payload = rooms.map((room) => {
      const json = room.toJSON();
      json.issueStats = statsMap.get(json.id) || { total: 0, done: 0, blocked: 0 };
      return json;
    });

    return res.json({ rooms: payload });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// POST /api/rooms - create a new room with optional starter template
router.post('/', async (req, res, next) => {
  try {
    const { title, deadline, template, includeStarterTasks } = req.body ?? {};
    const joinCode = await generateUniqueJoinCode();
    const chosenTemplate = typeof template === 'string' ? ROOM_TEMPLATES[template] : null;
    const shouldSeedTasks = includeStarterTasks !== false;

    const room = await Room.create({
      title,
      joinCode,
      deadline: deadline || null,
      tags: chosenTemplate ? [...chosenTemplate.tags] : [],
      ownerId: req.user.id,
      members: [req.user.id],
    });

    if (chosenTemplate && shouldSeedTasks) {
      await Issue.create(
        chosenTemplate.issues.map((item) => ({
          ...item,
          tags: item.tag ? [item.tag] : [],
          roomId: room._id,
          createdBy: req.user.id,
        }))
      );
    }

    await room.populate('members', '-passwordHash');
    const json = room.toJSON();
    json.issueStats = {
      total: chosenTemplate && shouldSeedTasks ? chosenTemplate.issues.length : 0,
      done:
        chosenTemplate && shouldSeedTasks
          ? chosenTemplate.issues.filter((i) => i.status === 'Done').length
          : 0,
      blocked: 0,
    };

    return res.status(201).json({ room: json });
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

// PATCH /api/rooms/:id - owner updates title/deadline/regenerateCode; members can manage custom tags
router.patch('/:id', async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (!isRoomMember(room, req.user.id)) {
      return res.status(403).json({ error: 'You are not a member of this room' });
    }

    const { title, deadline, regenerateCode, addTag, removeTag, tags } = req.body ?? {};
    const touchesOwnerFields =
      title !== undefined || deadline !== undefined || regenerateCode === true;

    if (touchesOwnerFields && String(room.ownerId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Only the room owner can update room settings' });
    }

    if (title !== undefined) room.title = title;
    if (deadline !== undefined) room.deadline = deadline || null;
    if (regenerateCode === true) room.joinCode = await generateUniqueJoinCode();

    if (Array.isArray(tags)) {
      const previousTags = Array.isArray(room.tags) ? [...room.tags] : [];
      const cleanedTags = [];
      for (const raw of tags) {
        if (typeof raw !== 'string') continue;
        const t = raw.trim();
        if (t && !cleanedTags.some((x) => x.toLowerCase() === t.toLowerCase())) {
          cleanedTags.push(t);
        }
      }
      room.tags = cleanedTags;
      const removedTags = previousTags.filter(
        (prev) => !cleanedTags.some((next) => next.toLowerCase() === prev.toLowerCase())
      );
      if (cleanedTags.length === 0) {
        await Issue.updateMany({ roomId: room._id }, { $set: { tag: '', tags: [] } });
      } else if (removedTags.length > 0) {
        await Issue.updateMany(
          { roomId: room._id, tag: { $in: removedTags } },
          { $set: { tag: '' } }
        );
        await Issue.updateMany(
          { roomId: room._id, tags: { $in: removedTags } },
          { $pull: { tags: { $in: removedTags } } }
        );
      }
    } else {
      if (typeof addTag === 'string' && addTag.trim()) {
        const cleanTag = addTag.trim();
        const exists = room.tags.some((t) => t.toLowerCase() === cleanTag.toLowerCase());
        if (!exists) {
          room.tags = [...room.tags, cleanTag];
        }
      }
      if (typeof removeTag === 'string' && removeTag.trim()) {
        const target = removeTag.trim().toLowerCase();
        const removed = room.tags.filter((t) => t.toLowerCase() === target);
        room.tags = room.tags.filter((t) => t.toLowerCase() !== target);
        if (removed.length > 0) {
          await Issue.updateMany(
            { roomId: room._id, tag: { $in: removed } },
            { $set: { tag: '' } }
          );
          await Issue.updateMany(
            { roomId: room._id, tags: { $in: removed } },
            { $pull: { tags: { $in: removed } } }
          );
        }
      }
    }

    await room.save();
    await room.populate('members', '-passwordHash');
    return res.json({ room });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// POST /api/rooms/:id/leave - allow non-owner members to leave a room
router.post('/:id/leave', async (req, res, next) => {
  try {
    const room = await loadAuthorizedRoom(req.params.id, req.user.id, res);
    if (!room) return;

    if (String(room.ownerId) === String(req.user.id)) {
      return res.status(400).json({ error: 'Room owner cannot leave; delete the room instead' });
    }

    await Promise.all([
      Room.findByIdAndUpdate(room._id, { $pull: { members: req.user.id } }),
      Issue.updateMany(
        { roomId: room._id, assignees: req.user.id },
        { $pull: { assignees: req.user.id } }
      ),
    ]);

    return res.status(204).send();
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

// GET /api/rooms/:id/issues - list room issues with filters, comment counts, and roomStats
router.get('/:id/issues', async (req, res, next) => {
  try {
    const room = await loadAuthorizedRoom(req.params.id, req.user.id, res);
    if (!room) return;

    const filter = { roomId: room._id };
    const { q, tag, blocked, assigneeId, priority, sort } = req.query;

    if (typeof q === 'string' && q.trim()) {
      const rx = { $regex: escapeRegex(q.trim()), $options: 'i' };
      filter.$or = [{ title: rx }, { description: rx }];
    }
    if (typeof tag === 'string' && tag.trim()) {
      const cleanTag = tag.trim();
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ tag: cleanTag }, { tags: cleanTag }] },
      ];
    }
    if (blocked === 'true') {
      filter.blocked = true;
    }
    if (typeof priority === 'string' && ISSUE_PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }
    if (typeof assigneeId === 'string' && assigneeId.trim()) {
      const val = assigneeId.trim();
      if (val === 'me') {
        filter.assignees = req.user.id;
      } else if (val === 'unassigned') {
        filter.assignees = { $size: 0 };
      } else {
        if (!mongoose.isObjectIdOrHexString(val)) {
          return res.status(400).json({ error: 'Invalid assignee filter' });
        }
        filter.assignees = val;
      }
    }

    const [issues, statsRows] = await Promise.all([
      Issue.find(filter)
        .populate('assignees', '-passwordHash')
        .populate('blockedBy', 'title status')
        .populate('createdBy', '-passwordHash')
        .sort({ createdAt: -1 }),
      Issue.aggregate([
        { $match: { roomId: room._id } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
            blocked: { $sum: { $cond: ['$blocked', 1, 0] } },
          },
        },
      ]),
    ]);

    const issueIds = issues.map((i) => i._id);
    const commentCounts = issueIds.length
      ? await Comment.aggregate([
          { $match: { issueId: { $in: issueIds } } },
          { $group: { _id: '$issueId', count: { $sum: 1 } } },
        ])
      : [];

    const countMap = new Map(commentCounts.map((c) => [String(c._id), c.count]));
    let payload = issues.map((issue) => {
      const json = issue.toJSON();
      json.commentCount = countMap.get(json.id) || 0;
      return json;
    });

    if (sort === 'priority') {
      payload = payload.sort(
        (a, b) => (PRIORITY_WEIGHT[b.priority] || 2) - (PRIORITY_WEIGHT[a.priority] || 2)
      );
    }

    const roomStats = statsRows[0]
      ? { total: statsRows[0].total, done: statsRows[0].done, blocked: statsRows[0].blocked }
      : { total: 0, done: 0, blocked: 0 };

    return res.json({ issues: payload, roomStats });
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

    const {
      title,
      description,
      status,
      tag,
      tags,
      priority,
      blocked,
      blockerNote,
      blockedBy,
      checklist,
      assignees,
      assigneeId,
    } = req.body ?? {};

    const rawAssignees = Array.isArray(assignees)
      ? assignees
      : assigneeId
        ? [assigneeId]
        : [];
    const uniqueAssignees = [...new Set(rawAssignees.map((id) => String(id)).filter(Boolean))];
    for (const id of uniqueAssignees) {
      if (!isRoomMember(room, id)) {
        return res.status(400).json({ error: 'All assignees must be members of this room' });
      }
    }

    let validBlockedBy = null;
    if (blockedBy) {
      const prereq = await Issue.findOne({ _id: blockedBy, roomId: room._id });
      if (!prereq) {
        return res.status(400).json({ error: 'Blocking task must belong to this room' });
      }
      if (prereq.status === 'Done') {
        return res.status(400).json({ error: 'Cannot be blocked by a task that is already Done' });
      }
      validBlockedBy = prereq._id;
    }

    const isDone = status === 'Done';
    const isBlocked = isDone ? false : Boolean(blocked || validBlockedBy);

    const rawTags = Array.isArray(tags)
      ? tags
      : typeof tag === 'string' && tag.trim()
        ? [tag]
        : [];
    const uniqueTags = [];
    for (const raw of rawTags) {
      if (typeof raw !== 'string') continue;
      const t = raw.trim();
      if (t && !uniqueTags.some((x) => x.toLowerCase() === t.toLowerCase())) {
        uniqueTags.push(t);
      }
    }

    const issue = await Issue.create({
      roomId: room._id,
      title,
      description,
      status,
      tag: uniqueTags[0] || '',
      tags: uniqueTags,
      priority,
      blocked: isBlocked,
      blockerNote: isBlocked ? blockerNote || '' : '',
      blockedBy: isBlocked ? validBlockedBy : null,
      checklist: Array.isArray(checklist) ? checklist : [],
      assignees: uniqueAssignees,
      createdBy: req.user.id,
    });

    await issue.populate([
      { path: 'assignees', select: '-passwordHash' },
      { path: 'blockedBy', select: 'title status' },
      { path: 'createdBy', select: '-passwordHash' },
    ]);
    const json = issue.toJSON();
    json.commentCount = 0;
    return res.status(201).json({ issue: json });
  } catch (err) {
    if (handleDbError(err, res)) return;
    return next(err);
  }
});

export default router;
