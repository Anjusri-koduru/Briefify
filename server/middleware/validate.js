import { validationResult } from 'express-validator';
import { sendError } from '../utils/apiResponse.js';

export function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array().map((e) => ({
      field: e.path || e.param || 'field',
      message: e.msg,
    }));
    return sendError(res, {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: formatted[0]?.message || 'Invalid request data.',
      errors: formatted,
    });
  }
  return next();
}
