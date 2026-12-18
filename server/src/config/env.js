import crypto from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.trim() === '') {
  if (isProd) {
    console.error('[config] FATAL: JWT_SECRET is not set. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"');
    process.exit(1);
  }
  // Development/test: generate a strong ephemeral secret automatically.
  // It is never printed, logged, or persisted — each restart issues new
  // tokens, so log in again after restarting the dev server.
  jwtSecret = crypto.randomBytes(64).toString('hex');
  console.warn('[config] JWT_SECRET not set — generated a secure ephemeral secret for this session.');
}

if (jwtSecret.length < 32) {
  console.error('[config] FATAL: JWT_SECRET is too short (min 32 chars).');
  process.exit(1);
}

const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  MONGODB_URI: process.env.MONGODB_URI || '',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  STORAGE_MODE: (process.env.STORAGE_MODE || 'auto').toLowerCase(), // auto | json | mongo
};

export default env;
