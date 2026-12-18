import env from './config/env.js';
import { createApp } from './app.js';
import { initDb } from './storage/db.js';

async function main() {
  await initDb();
  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[syncflow] Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

main().catch((err) => {
  console.error('[syncflow] Failed to start:', err);
  process.exit(1);
});
