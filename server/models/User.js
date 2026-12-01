import mongoose from 'mongoose';
import { toJSONTransform } from './toJSON.js';

export const DUCK_AVATARS = ['shades', 'cap', 'beanie', 'coffee'];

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
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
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
