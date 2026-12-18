import { body } from 'express-validator';
import { getDb } from '../storage/db.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';

export const listCategories = asyncHandler(async (req, res) => {
  const db = getDb();
  const categories = await db.categories.find({ userId: req.user.id });
  res.json({ success: true, categories });
});

export const createCategory = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 60 }),
  body('color').optional().isString().isLength({ max: 20 }),
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const { name, color = '#6366f1' } = req.body;
    const existing = await db.categories.find({ userId: req.user.id });
    if (existing.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new ApiError(409, 'Category already exists');
    }
    const category = await db.categories.create({ userId: req.user.id, name, color });
    res.status(201).json({ success: true, category });
  }),
];

export const updateCategory = [
  body('name').optional().trim().notEmpty().isLength({ max: 60 }),
  body('color').optional().isString().isLength({ max: 20 }),
  validate,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const category = await db.categories.findById(req.params.id);
    if (!category || String(category.userId) !== String(req.user.id)) {
      throw new ApiError(404, 'Category not found');
    }
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.color !== undefined) updates.color = req.body.color;
    const updated = await db.categories.update(req.params.id, updates);
    res.json({ success: true, category: updated });
  }),
];

export const deleteCategory = asyncHandler(async (req, res) => {
  const db = getDb();
  const category = await db.categories.findById(req.params.id);
  if (!category || String(category.userId) !== String(req.user.id)) {
    throw new ApiError(404, 'Category not found');
  }
  await db.categories.delete(req.params.id);
  // Reassign tasks in this category to "General"
  const tasks = await db.tasks.find({ userId: req.user.id, category: category.name });
  for (const t of tasks) {
    await db.tasks.update(t.id, { category: 'General' });
  }
  res.json({ success: true, message: 'Category deleted' });
});
