import express from 'express';
import { analyzeProject } from '../controllers/analysisController.js';
import { protect } from '../middleware/auth.js';
import { requireDatabase } from '../middleware/dbCheck.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { handleValidation } from '../middleware/validate.js';
import { projectIdRouteValidator } from '../utils/validators.js';

const router = express.Router();

router.post(
  '/:projectId',
  aiRateLimiter,
  requireDatabase,
  protect,
  projectIdRouteValidator,
  handleValidation,
  analyzeProject
);

export default router;
