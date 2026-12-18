import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { getDb } from '../storage/db.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export const register = [
  ...registerValidation,
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { name, email, password } = req.body;

    const existing = await db.users.findOne({ email });
    if (existing) throw new ApiError(409, 'An account with this email already exists');

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.users.create({ name, email, passwordHash });

    // Seed default categories for new users
    const defaults = [
      { name: 'Work', color: '#6366f1' },
      { name: 'Personal', color: '#10b981' },
      { name: 'Study', color: '#f59e0b' },
      { name: 'Health', color: '#ef4444' },
    ];
    for (const c of defaults) {
      await db.categories.create({ userId: user.id, name: c.name, color: c.color });
    }

    const token = signToken(user);
    res.status(201).json({ success: true, token, user: publicUser(user) });
  }),
];

export const login = [
  ...loginValidation,
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { email, password } = req.body;

    const user = await db.users.findOne({ email });
    if (!user) throw new ApiError(401, 'Invalid email or password');

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new ApiError(401, 'Invalid email or password');

    const token = signToken(user);
    res.json({ success: true, token, user: publicUser(user) });
  }),
];

export const me = asyncHandler(async (req, res) => {
  const db = getDb();
  const user = await db.users.findById(req.user.id);
  res.json({ success: true, user: publicUser(user) });
});
