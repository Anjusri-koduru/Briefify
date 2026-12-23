import express from 'express';
import { register, login, getMe, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { requireDatabase } from '../middleware/dbCheck.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { handleValidation } from '../middleware/validate.js';
import { registerValidator, loginValidator } from '../utils/validators.js';

const router = express.Router();

router.post('/register', authRateLimiter, requireDatabase, registerValidator, handleValidation, register);
router.post('/login', authRateLimiter, requireDatabase, loginValidator, handleValidation, login);
router.get('/me', protect, getMe);
router.put('/me', protect, updateProfile);

export default router;
