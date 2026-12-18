import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const ISSUE_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'];
export const ISSUE_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];
export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const checklistItemSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Checklist item text is required'],
      trim: true,
      minLength: [1, 'Checklist item cannot be empty'],
      maxLength: [120, 'Checklist item must be at most 120 characters'],
    },
    done: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
  },
  {
    toJSON: { transform: toJSONTransform },
  }
);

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
      trim: true,
      maxLength: [24, 'Tag must be at most 24 characters'],
      default: '',
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          minLength: [1, 'Tag must be at least 1 character'],
          maxLength: [24, 'Tag must be at most 24 characters'],
        },
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'An issue can have at most 6 tags',
      },
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: `Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`,
      },
      default: 'Medium',
    },
    blocked: {
      type: Boolean,
      default: false,
    },
    blockerNote: {
      type: String,
      default: '',
      trim: true,
      maxLength: [140, 'Blocker note must be at most 140 characters'],
    },
    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      default: null,
    },
    checklist: {
      type: [checklistItemSchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 10,
        message: 'An issue can have at most 10 checklist items',
      },
    },
    assignees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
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
