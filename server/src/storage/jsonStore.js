import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.SYNCFLOW_DATA_DIR
  ? path.resolve(process.env.SYNCFLOW_DATA_DIR)
  : path.join(__dirname, '..', '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'syncflow-db.json');

/**
 * Persistent JSON-file storage adapter.
 * Keeps all collections in memory and flushes atomically to disk on every
 * mutation, so data survives server restarts without any external database.
 */
class JsonStore {
  constructor() {
    this.collections = { users: [], tasks: [], categories: [] };
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        this.collections = { users: [], tasks: [], categories: [], ...raw };
      }
    } catch (err) {
      console.error('[JsonStore] Failed to load database file, starting fresh:', err.message);
    }
  }

  _flush() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.collections, null, 2));
    fs.renameSync(tmp, DB_FILE); // atomic on POSIX; on Windows rename over existing works in Node >= 14 via fs.renameSync? fallback below
  }

  _match(doc, query = {}) {
    return Object.entries(query).every(([key, val]) => {
      if (val && typeof val === 'object' && !(val instanceof Date)) {
        if ('$in' in val) return val.$in.includes(doc[key]);
        if ('$ne' in val) return doc[key] !== val.$ne;
        if ('$gte' in val || '$lte' in val || '$lt' in val || '$gt' in val) {
          const d = new Date(doc[key]);
          if ('$gte' in val && !(d >= new Date(val.$gte))) return false;
          if ('$lte' in val && !(d <= new Date(val.$lte))) return false;
          if ('$lt' in val && !(d < new Date(val.$lt))) return false;
          if ('$gt' in val && !(d > new Date(val.$gt))) return false;
          return true;
        }
      }
      return doc[key] === val;
    });
  }

  _sort(docs, sort) {
    if (!sort) return docs;
    const [field, dir] = Object.entries(sort)[0] || [];
    if (!field) return docs;
    const sign = dir === -1 || dir === 'desc' ? -1 : 1;
    return [...docs].sort((a, b) => {
      const av = a[field], bv = b[field];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return av > bv ? sign : av < bv ? -sign : 0;
    });
  }

  collection(name) {
    const docs = this.collections[name];
    if (!docs) throw new Error(`Unknown collection: ${name}`);
    const self = this;
    return {
      async find(query = {}, { sort, limit } = {}) {
        let res = docs.filter((d) => self._match(d, query));
        res = self._sort(res, sort);
        if (limit) res = res.slice(0, limit);
        return res.map((d) => ({ ...d }));
      },
      async findById(id) {
        const doc = docs.find((d) => d.id === id || d._id === id);
        return doc ? { ...doc } : null;
      },
      async findOne(query = {}) {
        const doc = docs.find((d) => self._match(d, query));
        return doc ? { ...doc } : null;
      },
      async create(data) {
        const now = new Date().toISOString();
        const doc = {
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        docs.push(doc);
        self._flush();
        return { ...doc };
      },
      async update(id, data) {
        const idx = docs.findIndex((d) => d.id === id || d._id === id);
        if (idx === -1) return null;
        const { id: _i, _id: _u, createdAt: _c, ...rest } = data;
        docs[idx] = { ...docs[idx], ...rest, updatedAt: new Date().toISOString() };
        self._flush();
        return { ...docs[idx] };
      },
      async delete(id) {
        const idx = docs.findIndex((d) => d.id === id || d._id === id);
        if (idx === -1) return null;
        const [removed] = docs.splice(idx, 1);
        self._flush();
        return { ...removed };
      },
    };
  }
}

export default JsonStore;
