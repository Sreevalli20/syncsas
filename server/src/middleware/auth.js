import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { getDb } from '../storage/db.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const db = getDb();
  const user = await db.users.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User no longer exists');

  req.user = { id: user.id, email: user.email, name: user.name };
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, env.JWT_SECRET);
      const db = getDb();
      const user = await db.users.findById(payload.sub);
      if (user) req.user = { id: user.id, email: user.email, name: user.name };
    } catch { /* ignore */ }
  }
  next();
});
