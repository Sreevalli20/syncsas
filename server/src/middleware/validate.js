import { validationResult } from 'express-validator';
import { ApiError } from '../utils/errors.js';
import { asyncHandler } from '../utils/errors.js';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(new ApiError(400, 'Validation failed', details));
  }
  next();
}

export { asyncHandler };
