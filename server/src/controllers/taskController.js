import { body, query } from 'express-validator';
import { getDb } from '../storage/db.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';

const priorities = ['low', 'medium', 'high', 'urgent'];
const statuses = ['todo', 'in_progress', 'completed'];

const createValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('priority').optional().isIn(priorities),
  body('status').optional().isIn(statuses),
  body('category').optional().isString().isLength({ max: 60 }),
  body('dueDate').optional({ values: 'null' }).isISO8601().withMessage('Invalid due date'),
  body('tags').optional().isArray(),
  body('tags.*').optional().isString().isLength({ max: 40 }),
];

const updateValidation = [
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('priority').optional().isIn(priorities),
  body('status').optional().isIn(statuses),
  body('category').optional().isString().isLength({ max: 60 }),
  body('dueDate').optional({ values: 'null' }).isISO8601(),
  body('tags').optional().isArray(),
  body('tags.*').optional().isString().isLength({ max: 40 }),
];

async function findOwnedTask(req) {
  const db = getDb();
  const task = await db.tasks.findById(req.params.id);
  if (!task || String(task.userId) !== String(req.user.id)) {
    throw new ApiError(404, 'Task not found');
  }
  return task;
}

export const listTasks = [
  query('status').optional().isIn(statuses),
  query('priority').optional().isIn(priorities),
  query('category').optional().isString(),
  query('search').optional().isString().isLength({ max: 200 }),
  query('due').optional().isIn(['overdue', 'today', 'upcoming', 'none']),
  query('sort').optional().isIn(['createdAt', '-createdAt', 'dueDate', '-dueDate', 'priority', 'title']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 200 }),
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { status, priority, category, search, due, sort, page = 1, limit = 100 } = req.query;

    // Build a plain-object filter supported by both storage adapters
    const filter = { userId: req.user.id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    let tasks = await db.tasks.find(filter, { limit: 1000 });

    if (search) {
      const q = search.toLowerCase();
      tasks = tasks.filter(
        (t) =>
          t.title?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    }

    const now = new Date();
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);
    if (due === 'overdue') {
      tasks = tasks.filter((t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed');
    } else if (due === 'today') {
      tasks = tasks.filter((t) => t.dueDate && new Date(t.dueDate) <= todayEnd);
    } else if (due === 'upcoming') {
      tasks = tasks.filter((t) => t.dueDate && new Date(t.dueDate) > todayEnd);
    } else if (due === 'none') {
      tasks = tasks.filter((t) => !t.dueDate);
    }

    const priorityRank = { urgent: 0, high: 1, medium: 2, low: 3 };
    const sorters = {
      createdAt: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      '-createdAt': (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      dueDate: (a, b) => (a.dueDate ? new Date(a.dueDate) : Infinity) - (b.dueDate ? new Date(b.dueDate) : Infinity),
      '-dueDate': (a, b) => (b.dueDate ? new Date(b.dueDate) : -Infinity) - (a.dueDate ? new Date(a.dueDate) : -Infinity),
      priority: (a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9),
      title: (a, b) => (a.title || '').localeCompare(b.title || ''),
    };
    tasks.sort(sorters[sort || '-createdAt']);

    const total = tasks.length;
    const start = (Number(page) - 1) * Number(limit);
    tasks = tasks.slice(start, start + Number(limit));

    res.json({ success: true, tasks, total, page: Number(page), limit: Number(limit) });
  }),
];

export const getTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTask(req);
  res.json({ success: true, task });
});

export const createTask = [
  ...createValidation,
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { title, description = '', priority = 'medium', status = 'todo', category = 'General', dueDate = null, tags = [] } = req.body;
    const task = await db.tasks.create({
      userId: req.user.id,
      title,
      description,
      priority,
      status,
      category,
      dueDate: dueDate || null,
      tags,
    });
    res.status(201).json({ success: true, task });
  }),
];

export const updateTask = [
  ...updateValidation,
  validate,
  asyncHandler(async (req, res) => {
    await findOwnedTask(req);
    const db = getDb();
    const allowed = ['title', 'description', 'priority', 'status', 'category', 'dueDate', 'tags'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const task = await db.tasks.update(req.params.id, updates);
    res.json({ success: true, task });
  }),
];

export const deleteTask = asyncHandler(async (req, res) => {
  await findOwnedTask(req);
  const db = getDb();
  await db.tasks.delete(req.params.id);
  res.json({ success: true, message: 'Task deleted' });
});
