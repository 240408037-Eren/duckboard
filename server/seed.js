import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Room from './models/Room.js';
import Issue from './models/Issue.js';
import Comment from './models/Comment.js';

async function seed() {
  await connectDB();

  await Promise.all([
    Comment.deleteMany({}),
    Issue.deleteMany({}),
    Room.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('DuckBoard2026!', 12);

  const [eren, faruk, omer] = await User.create([
    {
      name: 'Eren Ozan Yazar',
      email: 'eren@duckboard.dev',
      passwordHash,
      avatar: 'shades',
    },
    {
      name: 'Faruk Tonyalı',
      email: 'faruk@duckboard.dev',
      passwordHash,
      avatar: 'bow',
    },
    {
      name: 'Ömer Asaf Gültekin',
      email: 'omer@duckboard.dev',
      passwordHash,
      avatar: 'coffee',
    },
  ]);

  const room = await Room.create({
    title: '48h Indie Game Jam',
    joinCode: 'DUCK-7421',
    tags: ['Code', 'Art', 'Audio', 'Design', 'QA'],
    deadline: new Date(Date.now() + 36 * 60 * 60 * 1000),
    ownerId: eren._id,
    members: [eren._id, faruk._id, omer._id],
    links: [
      { label: 'GitHub Repo', url: 'https://github.com/240408037-Eren/duckboard' },
      { label: 'Figma UI Kit', url: 'https://www.figma.com' },
      { label: 'Design Doc', url: 'https://drive.google.com' },
    ],
  });

  const physicsIssue = await Issue.create({
    roomId: room._id,
    title: 'Balance player jump physics',
    description: 'Tune coyote time and jump buffer feel for keyboard controls.',
    status: 'To Do',
    tag: 'Design',
    priority: 'Medium',
    blocked: false,
    assignees: [eren._id],
    createdBy: eren._id,
  });

  const issues = await Issue.create([
    {
      roomId: room._id,
      title: 'Draw 3 duckling idle sprites',
      description: 'Export 64x64 transparent PNGs for shades, bow, and coffee ducks.',
      status: 'To Do',
      tag: 'Art',
      priority: 'High',
      blocked: false,
      checklist: [
        { text: 'Shades duck sprite', done: true, priority: 'High' },
        { text: 'Bow & coffee sprites', done: false, priority: 'Medium' },
      ],
      assignees: [faruk._id, omer._id],
      createdBy: faruk._id,
    },
    {
      roomId: room._id,
      title: 'Fix hitbox collision on moving platforms',
      description: 'Player clips through platform edge when landing at high vertical speed.',
      status: 'In Progress',
      tag: 'Code',
      priority: 'Critical',
      blocked: true,
      blockedBy: physicsIssue._id,
      blockerNote: 'Waiting on fixed timestep delta in physics loop',
      assignees: [faruk._id, eren._id],
      createdBy: omer._id,
    },
    {
      roomId: room._id,
      title: 'Record quack & splash sound effects',
      description: 'Normalize volume and export short WAV/OGG clips.',
      status: 'In Progress',
      tag: 'Audio',
      priority: 'Low',
      blocked: false,
      assignees: [omer._id],
      createdBy: eren._id,
    },
    {
      roomId: room._id,
      title: 'Test JWT session restore on refresh',
      description: 'Verify /api/auth/me restores user state and handles expired tokens.',
      status: 'Review',
      tag: 'QA',
      priority: 'High',
      blocked: false,
      assignees: [eren._id],
      createdBy: eren._id,
    },
    {
      roomId: room._id,
      title: 'Set up MongoDB Docker Compose volume',
      description: 'Confirmed mongo:8 persists data across container restarts.',
      status: 'Done',
      tag: 'Code',
      priority: 'Medium',
      blocked: false,
      assignees: [omer._id],
      createdBy: eren._id,
    },
  ]);

  const allIssues = [physicsIssue, ...issues];

  await Comment.create([
    {
      issueId: allIssues[2]._id,
      authorId: omer._id,
      text: 'Blocked until we lock the fixed timestep delta in the physics loop.',
    },
    {
      issueId: allIssues[2]._id,
      authorId: faruk._id,
      text: 'Reproduced on level 2 — testing swept AABB check next.',
    },
    {
      issueId: allIssues[4]._id,
      authorId: eren._id,
      text: 'Verified AbortController cleanup and 401 redirect flow.',
    },
  ]);

  console.log(
    `Seeded 3 users, 1 room (${room.joinCode}), ${allIssues.length} issues, and 3 comments.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
