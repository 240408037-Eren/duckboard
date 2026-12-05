import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const DEFAULT_ROOM_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const pinnedLinkSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Link label is required'],
      trim: true,
      minLength: [1, 'Link label must be at least 1 character'],
      maxLength: [40, 'Link label must be at most 40 characters'],
    },
    url: {
      type: String,
      required: [true, 'Link URL is required'],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: 'Link URL must use http: or https:',
      },
    },
  },
  {
    toJSON: { transform: toJSONTransform },
  }
);

const roomSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Room title is required'],
      trim: true,
      minLength: [1, 'Room title must be at least 1 character'],
      maxLength: [80, 'Room title must be at most 80 characters'],
    },
    joinCode: {
      type: String,
      required: [true, 'Join code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    deadline: {
      type: Date,
      default: null,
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
      default: () => [...DEFAULT_ROOM_TAGS],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 12,
        message: 'A room can have at most 12 tags',
      },
    },
    links: {
      type: [pinnedLinkSchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 8,
        message: 'A room can have at most 8 pinned links',
      },
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: toJSONTransform },
  }
);

const Room = mongoose.model('Room', roomSchema);

export default Room;
