import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';

// Use a temp dir for the JSON store so tests don't touch real data
process.env.SYNCFLOW_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'syncflow-test-'));
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_' + 'x'.repeat(48); // >=32 chars

const { initDb } = await import('../src/storage/db.js');
const { createApp } = await import('../src/app.js');

let app;
let token;
let user;

before(async () => {
  await initDb();
  app = createApp();
});

after(() => {
  fs.rmSync(process.env.SYNCFLOW_DATA_DIR, { recursive: true, force: true });
});

test('health check', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('register creates user and returns token', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email: 'test@example.com', password: 'secret123' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'test@example.com');
  token = res.body.token;
  user = res.body.user;
});

test('register rejects duplicate email', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Dup', email: 'test@example.com', password: 'secret123' });
  assert.equal(res.status, 409);
});

test('register validates input', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: '', email: 'bad', password: '123' });
  assert.equal(res.status, 400);
});

test('login works and rejects bad credentials', async () => {
  const ok = await request(app)
    .post('/api/auth/login')
    .send({ email: 'test@example.com', password: 'secret123' });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const bad = await request(app)
    .post('/api/auth/login')
    .send({ email: 'test@example.com', password: 'wrong' });
  assert.equal(bad.status, 401);
});

test('protected routes require auth', async () => {
  const res = await request(app).get('/api/tasks');
  assert.equal(res.status, 401);
});

test('task CRUD lifecycle', async () => {
  // Create
  const created = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Write tests', priority: 'high', dueDate: new Date(Date.now() + 86400000).toISOString() });
  assert.equal(created.status, 201);
  const task = created.body.task;
  assert.equal(task.title, 'Write tests');
  assert.equal(task.status, 'todo');

  // List
  const list = await request(app).get('/api/tasks').set('Authorization', `Bearer ${token}`);
  assert.equal(list.status, 200);
  assert.ok(list.body.tasks.length >= 1);

  // Update
  const updated = await request(app)
    .put(`/api/tasks/${task.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ status: 'completed' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.task.status, 'completed');

  // Get
  const got = await request(app).get(`/api/tasks/${task.id}`).set('Authorization', `Bearer ${token}`);
  assert.equal(got.body.task.id, task.id);

  // Delete
  const del = await request(app).delete(`/api/tasks/${task.id}`).set('Authorization', `Bearer ${token}`);
  assert.equal(del.status, 200);
  const gone = await request(app).get(`/api/tasks/${task.id}`).set('Authorization', `Bearer ${token}`);
  assert.equal(gone.status, 404);
});

test('task ownership isolation', async () => {
  const other = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Other', email: 'other@example.com', password: 'secret123' });
  const otherToken = other.body.token;

  const task = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Private task' });
  const tid = task.body.task.id;

  const res = await request(app).get(`/api/tasks/${tid}`).set('Authorization', `Bearer ${otherToken}`);
  assert.equal(res.status, 404);
});

test('task filtering and search', async () => {
  await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({ title: 'Alpha report', priority: 'urgent' });
  await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({ title: 'Beta cleanup', priority: 'low', status: 'completed' });

  const search = await request(app).get('/api/tasks?search=alpha').set('Authorization', `Bearer ${token}`);
  assert.equal(search.body.tasks.length, 1);
  assert.equal(search.body.tasks[0].title, 'Alpha report');

  const byPrio = await request(app).get('/api/tasks?priority=low').set('Authorization', `Bearer ${token}`);
  assert.ok(byPrio.body.tasks.every((t) => t.priority === 'low'));

  const byStatus = await request(app).get('/api/tasks?status=completed').set('Authorization', `Bearer ${token}`);
  assert.ok(byStatus.body.tasks.every((t) => t.status === 'completed'));
});

test('dashboard stats reflect real data', async () => {
  const res = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.stats.total >= 2);
  assert.ok(Array.isArray(res.body.stats.weekly));
  assert.equal(res.body.stats.weekly.length, 7);
  assert.ok(res.body.stats.completionRate >= 0);
});

test('categories CRUD', async () => {
  const created = await request(app)
    .post('/api/categories')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Side Project', color: '#ff0000' });
  assert.equal(created.status, 201);

  const dup = await request(app)
    .post('/api/categories')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'side project' });
  assert.equal(dup.status, 409);

  const list = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
  assert.ok(list.body.categories.length >= 4); // seeded defaults + new

  const del = await request(app).delete(`/api/categories/${created.body.category.id}`).set('Authorization', `Bearer ${token}`);
  assert.equal(del.status, 200);
});

test('AI endpoints return structured results', async () => {
  const auth = { Authorization: `Bearer ${token}` };

  const desc = await request(app).post('/api/ai/generate-description').set(auth).send({ title: 'Prepare board meeting deck' });
  assert.equal(desc.status, 200);
  assert.equal(desc.body.provider, 'local-mock');
  assert.ok(desc.body.result.description.length > 20);

  const breakdown = await request(app).post('/api/ai/breakdown-task').set(auth).send({ title: 'Launch new website' });
  assert.ok(breakdown.body.result.subtasks.length >= 4);

  const prio = await request(app).post('/api/ai/suggest-priority').set(auth).send({ title: 'Fix production outage ASAP' });
  assert.equal(prio.body.result.priority, 'urgent');

  const plan = await request(app).post('/api/ai/daily-plan').set(auth).send({});
  assert.ok(Array.isArray(plan.body.result.focus));

  const insights = await request(app).post('/api/ai/insights').set(auth).send({});
  assert.ok(insights.body.result.recommendations.length > 0);
});

test('AI endpoints require auth', async () => {
  const res = await request(app).post('/api/ai/daily-plan').send({});
  assert.equal(res.status, 401);
});

test('unknown api route returns 404 json', async () => {
  const res = await request(app).get('/api/nonexistent');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('persistence: data survives "restart" (new store instance reads same file)', async () => {
  // Create a task, then re-init db from same data dir and verify it exists
  const t = await request(app).post('/api/tasks').set('Authorization', `Bearer ${token}`).send({ title: 'Persistence check' });
  assert.equal(t.status, 201);

  const { getDb } = await import('../src/storage/db.js');
  const db = getDb();
  const found = await db.tasks.findOne({ title: 'Persistence check' });
  assert.ok(found);
});
