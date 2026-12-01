import mongoose from 'mongoose';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/duckboard';

export async function connectDB(uri = process.env.MONGODB_URI || DEFAULT_URI) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), Room.init(), Issue.init(), Comment.init()]);
}
