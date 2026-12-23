import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    status: 404,
    code: 'NOT_FOUND',
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  console.error('[SERVER ERROR]', err);

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      status: 400,
      code: 'MONGOOSE_VALIDATION_ERROR',
      message: messages[0]?.message || 'Validation failed.',
      errors: messages,
    });
  }

  if (err.name === 'CastError') {
    return sendError(res, {
      status: 400,
      code: 'INVALID_ID',
      message: `Invalid identifier format for field "${err.path}".`,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, {
      status: 409,
      code: 'DUPLICATE_KEY',
      message: `A record with that ${field} already exists.`,
    });
  }

  if (err.type === 'entity.parse.failed') {
    return sendError(res, {
      status: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON payload in request body.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  return sendError(res, {
    status: statusCode,
    code: err.code || 'INTERNAL_ERROR',
    message:
      statusCode >= 500
        ? 'An unexpected server error occurred. Please try again.'
        : err.message || 'Request failed.',
  });
}
