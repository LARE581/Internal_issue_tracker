import mongoose from 'mongoose';
import {
  ALL_ISSUE_STATUSES,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUS,
} from '../constants/issueStatus.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ALL_ISSUE_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      enum: ISSUE_CATEGORIES,
      default: 'OTHER',
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ALL_ISSUE_STATUSES,
      default: ISSUE_STATUS.OPEN,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        if (ret._id) {
          ret.id = ret._id.toString();
          delete ret._id;
        }
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Issue = mongoose.model('Issue', issueSchema);
