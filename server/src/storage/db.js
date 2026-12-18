import env from '../config/env.js';
import JsonStore from './jsonStore.js';
import * as mongo from './mongoStore.js';

/**
 * Database adapter.
 *
 * STORAGE_MODE=auto (default): use MongoDB when MONGODB_URI is set,
 * otherwise fall back to the persistent JSON file store.
 * STORAGE_MODE=json   : force JSON file store
 * STORAGE_MODE=mongo  : force MongoDB (fails fast if MONGODB_URI missing)
 */

let backend = null;
let collections = null;

function buildJsonCollections() {
  const store = new JsonStore();
  return {
    users: store.collection('users'),
    tasks: store.collection('tasks'),
    categories: store.collection('categories'),
  };
}

async function init() {
  const mode = env.STORAGE_MODE;
  const useMongo = mode === 'mongo' || (mode === 'auto' && !!env.MONGODB_URI);

  if (useMongo) {
    try {
      await mongo.connect();
      const m = mongo.getModels();
      backend = 'mongodb';
      collections = {
        users: mongo.adaptModel(m.User),
        tasks: mongo.adaptModel(m.Task),
        categories: mongo.adaptModel(m.Category),
      };
    } catch (err) {
      if (mode === 'mongo') throw err;
      console.warn(`[db] MongoDB connection failed (${err.message}). Falling back to JSON file storage.`);
      backend = 'json';
      collections = buildJsonCollections();
    }
  } else {
    backend = 'json';
    collections = buildJsonCollections();
  }

  console.log(`[db] Storage backend: ${backend}`);
}

function getDb() {
  if (!collections) throw new Error('Database not initialized. Call initDb() first.');
  return { backend, users: collections.users, tasks: collections.tasks, categories: collections.categories };
}

export { init as initDb, getDb };
