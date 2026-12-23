import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { isDatabaseConnected } from '../config/db.js';
import { sendError } from '../utils/apiResponse.js';

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return sendError(res, {
        status: 401,
        code: 'AUTH_REQUIRED',
        message: 'Authentication required. Please log in to continue.',
      });
    }

    if (!isDatabaseConnected()) {
      return sendError(res, {
        status: 503,
        code: 'DATABASE_NOT_CONNECTED',
        message:
          'Database is not connected. Add your MongoDB Atlas URI to server/.env and restart the backend.',
      });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return sendError(res, {
        status: 401,
        code: 'USER_NOT_FOUND',
        message: 'Your session is no longer valid. Please log in again.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, {
        status: 401,
        code: 'TOKEN_EXPIRED',
        message: 'Your session has expired. Please log in again.',
      });
    }
    return sendError(res, {
      status: 401,
      code: 'INVALID_TOKEN',
      message: 'Invalid authentication token. Please log in again.',
    });
  }
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, {
        status: 403,
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.',
      });
    }
    return next();
  };
}
