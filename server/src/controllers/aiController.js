import { body } from 'express-validator';
import { getDb } from '../storage/db.js';
import { asyncHandler } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';
import * as ai from '../services/aiService.js';

export const generateDescription = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  validate,
  asyncHandler(async (req, res) => {
    res.json(await ai.generateDescription(req.body));
  }),
];

export const breakdownTask = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  validate,
  asyncHandler(async (req, res) => {
    res.json(await ai.breakdownTask(req.body));
  }),
];

export const suggestPriority = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('dueDate').optional({ values: 'null' }).isISO8601(),
  validate,
  asyncHandler(async (req, res) => {
    res.json(await ai.suggestPriority(req.body));
  }),
];

export const dailyPlan = asyncHandler(async (req, res) => {
  const db = getDb();
  const tasks = await db.tasks.find({ userId: req.user.id, status: { $ne: 'completed' } }, { limit: 1000 });
  res.json(await ai.dailyPlan(tasks, req.body || {}));
});

export const insights = asyncHandler(async (req, res) => {
  const db = getDb();
  const tasks = await db.tasks.find({ userId: req.user.id }, { limit: 10000 });

  // Compute the same shape the dashboard uses
  const now = new Date();
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfToday); startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed');
  const stats = {
    total,
    completed: completed.length,
    inProgress: tasks.filter((t) => t.status === 'in_progress').length,
    overdue: tasks.filter((t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed').length,
    completionRate: total === 0 ? 0 : Math.round((completed.length / total) * 100),
    byPriority: tasks.reduce((acc, t) => {
      if (t.status !== 'completed') acc[t.priority] = (acc[t.priority] || 0) + 1;
      return acc;
    }, {}),
    weekly: (() => {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(startOfToday); d.setDate(d.getDate() - i);
        days.push({ date: d.toISOString().slice(0, 10), completed: 0 });
      }
      const idx = Object.fromEntries(days.map((d, i) => [d.date, i]));
      for (const t of completed) {
        const i = idx[new Date(t.updatedAt).toISOString().slice(0, 10)];
        if (i !== undefined) days[i].completed += 1;
      }
      return days;
    })(),
  };

  res.json(await ai.getInsights(stats));
});
