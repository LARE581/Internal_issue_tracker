import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (role !== undefined && role !== ROLES.EMPLOYEE) {
      throw new AppError('Public registration is restricted to EMPLOYEE accounts.', 403);
    }

    if (!name || !email || !password) {
      throw new AppError('Name, email, and password are required.', 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: ROLES.EMPLOYEE,
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
}
