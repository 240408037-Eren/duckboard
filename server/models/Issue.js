import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
export const ISSUE_TAGS = ['Code', 'Art', 'Audio', 'Design'];

const issueSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Room is required'],
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minLength: [1, 'Issue title must be at least 1 character'],
      maxLength: [120, 'Issue title must be at most 120 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxLength: [2000, 'Description must be at most 2000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: `Status must be one of: ${ISSUE_STATUSES.join(', ')}`,
      },
      default: 'To Do',
    },
    tag: {
      type: String,
      enum: {
        values: ISSUE_TAGS,
        message: `Tag must be one of: ${ISSUE_TAGS.join(', ')}`,
      },
      default: 'Code',
    },
    blocked: {
      type: Boolean,
      default: false,
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: toJSONTransform },
  }
);

const Issue = mongoose.model('Issue', issueSchema);

export default Issue;
