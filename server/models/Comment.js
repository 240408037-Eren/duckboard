import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

const commentSchema = new mongoose.Schema(
  {
    issueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: [true, 'Issue is required'],
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required'],
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minLength: [1, 'Comment cannot be empty'],
      maxLength: [1000, 'Comment must be at most 1000 characters'],
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: toJSONTransform },
  }
);

const Comment = mongoose.model('Comment', commentSchema);

export default Comment;
