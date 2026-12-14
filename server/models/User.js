import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const DUCK_AVATARS = ['shades', 'bow', 'cap', 'beanie', 'coffee'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minLength: [1, 'Name must be at least 1 character'],
      maxLength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_PATTERN, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    avatar: {
      type: String,
      enum: {
        values: DUCK_AVATARS,
        message: `Avatar must be one of: ${DUCK_AVATARS.join(', ')}`,
      },
      default: 'shades',
    },
  },
  {
    timestamps: true,
    strict: true,
    toJSON: {
      transform(doc, ret) {
        toJSONTransform(doc, ret);
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);

export default User;
