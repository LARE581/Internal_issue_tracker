import mongoose from 'mongoose';
import {
  ALL_ISSUE_STATUSES,
  ALLOWED_TRANSITIONS,
  ISSUE_STATUS,
  isValidStatusTransition,
} from '../constants/issueStatus.js';
import { ROLES } from '../constants/roles.js';
import { Issue } from '../models/Issue.js';
import { AppError } from '../utils/AppError.js';

export async function createIssue(req, res, next) {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      throw new AppError('Title and description are required.', 400);
    }

    const issue = await Issue.create({
      title: String(title).trim(),
      description: String(description).trim(),
      ...(category ? { category } : {}),
      ...(priority ? { priority } : {}),
      status: ISSUE_STATUS.OPEN,
      createdBy: req.user._id,
      statusHistory: [
        {
          status: ISSUE_STATUS.OPEN,
          changedBy: req.user._id,
          changedAt: new Date(),
        },
      ],
    });

    await issue.populate([
      { path: 'createdBy', select: 'name email role' },
      { path: 'statusHistory.changedBy', select: 'name email role' },
    ]);

    res.status(201).json({
      success: true,
      issue: issue.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssues(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === ROLES.EMPLOYEE) {
      filter.createdBy = req.user._id;
    }

    if (req.query.status) {
      const status = String(req.query.status).toUpperCase();
      if (!ALL_ISSUE_STATUSES.includes(status)) {
        throw new AppError(
          `Invalid status filter '${req.query.status}'. Allowed values: ${ALL_ISSUE_STATUSES.join(', ')}.`,
          400
        );
      }
      filter.status = status;
    }

    const issues = await Issue.find(filter)
      .populate('createdBy', 'name email role')
      .populate('statusHistory.changedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: issues.length,
      issues: issues.map((issue) => issue.toJSON()),
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid issue ID format.', 400);
    }

    const issue = await Issue.findById(id)
      .populate('createdBy', 'name email role')
      .populate('statusHistory.changedBy', 'name email role');

    if (!issue) {
      throw new AppError('Issue not found.', 404);
    }

    if (
      req.user.role === ROLES.EMPLOYEE &&
      issue.createdBy._id.toString() !== req.user._id.toString()
    ) {
      throw new AppError('Access denied. You can only view your own issues.', 403);
    }

    res.status(200).json({
      success: true,
      issue: issue.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIssueStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status: rawNextStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      throw new AppError('Invalid issue ID format.', 400);
    }

    if (!rawNextStatus) {
      throw new AppError('Target status is required.', 400);
    }

    const nextStatus = String(rawNextStatus).trim().toUpperCase();
    if (!ALL_ISSUE_STATUSES.includes(nextStatus)) {
      throw new AppError(
        `Invalid status '${rawNextStatus}'. Allowed values: ${ALL_ISSUE_STATUSES.join(', ')}.`,
        400
      );
    }

    const existingIssue = await Issue.findById(id);
    if (!existingIssue) {
      throw new AppError('Issue not found.', 404);
    }

    if (!isValidStatusTransition(existingIssue.status, nextStatus)) {
      const expectedNext = ALLOWED_TRANSITIONS[existingIssue.status];
      const hint = expectedNext
        ? `Only transition from ${existingIssue.status} to ${expectedNext} is allowed.`
        : `Issue is already ${existingIssue.status} and cannot be modified further.`;
      throw new AppError(
        `Invalid status transition from ${existingIssue.status} to ${nextStatus}. ${hint} Skipping steps or reverting to previous states is not allowed.`,
        400
      );
    }

    const updatedIssue = await Issue.findOneAndUpdate(
      { _id: existingIssue._id, status: existingIssue.status },
      {
        $set: { status: nextStatus },
        $push: {
          statusHistory: {
            status: nextStatus,
            changedBy: req.user._id,
            changedAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true }
    )
      .populate('createdBy', 'name email role')
      .populate('statusHistory.changedBy', 'name email role');

    if (!updatedIssue) {
      throw new AppError('Issue status changed concurrently. Please refresh and try again.', 409);
    }

    res.status(200).json({
      success: true,
      issue: updatedIssue.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}
