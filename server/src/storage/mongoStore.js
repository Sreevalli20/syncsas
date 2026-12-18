import mongoose from 'mongoose';
import env from '../config/env.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['todo', 'in_progress', 'completed'], default: 'todo' },
  category: { type: String, default: 'General' },
  dueDate: { type: Date, default: null },
  tags: { type: [String], default: [] },
}, { timestamps: true });

taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, dueDate: 1 });

const categorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  color: { type: String, default: '#6366f1' },
}, { timestamps: true });

categorySchema.index({ userId: 1, name: 1 }, { unique: true });

const models = {};

function toPlain(doc) {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  obj.id = String(obj._id);
  obj.userId = String(obj.userId);
  return obj;
}

function toObjectIdIfValid(value) {
  if (typeof value === 'string' && mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  return value;
}

function normalizeQuery(query = {}) {
  const q = { ...query };
  if (q.userId !== undefined) q.userId = toObjectIdIfValid(q.userId);
  return q;
}

function normalizeData(data = {}) {
  const d = { ...data };
  if (d.userId !== undefined) d.userId = toObjectIdIfValid(d.userId);
  return d;
}

function adapt(model) {
  return {
    async find(query = {}, { sort, limit } = {}) {
      const q = model.find(normalizeQuery(query));
      if (sort) {
        const [field, dir] = Object.entries(sort)[0];
        q.sort({ [field]: dir === -1 || dir === 'desc' ? -1 : 1 });
      }
      if (limit) q.limit(limit);
      const docs = await q.exec();
      return docs.map(toPlain);
    },
    async findById(id) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      return toPlain(await model.findById(id).exec());
    },
    async findOne(query = {}) {
      return toPlain(await model.findOne(normalizeQuery(query)).exec());
    },
    async create(data) {
      const doc = await model.create(normalizeData(data));
      return toPlain(doc);
    },
    async update(id, data) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const { _id, id: _i, createdAt, updatedAt, ...rest } = data;
      return toPlain(await model.findByIdAndUpdate(id, normalizeData(rest), { new: true, runValidators: true }).exec());
    },
    async delete(id) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      return toPlain(await model.findByIdAndDelete(id).exec());
    },
  };
}

async function connect() {
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is not configured');
  await mongoose.connect(env.MONGODB_URI);
  models.User = mongoose.model('User', userSchema);
  models.Task = mongoose.model('Task', taskSchema);
  models.Category = mongoose.model('Category', categorySchema);
}

function getModels() {
  return models;
}

export { connect, getModels, adapt as adaptModel };
