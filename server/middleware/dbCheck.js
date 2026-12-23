import { getDatabaseStatus } from '../config/db.js';
import { sendError } from '../utils/apiResponse.js';

export function requireDatabase(req, res, next) {
  const status = getDatabaseStatus();
  if (!status.connected) {
    return sendError(res, {
      status: 503,
      code: 'DATABASE_NOT_CONNECTED',
      message: status.message,
      errors: {
        reason: status.reason,
        configured: status.configured,
        instructions:
          'Add your MongoDB Atlas connection string to MONGODB_URI in server/.env and restart the backend server.',
      },
    });
  }
  return next();
}
