import express from 'express';
import { body, param } from 'express-validator';
import {
  getClientPortalProject,
  submitClientAnswer,
  submitRequirementApproval,
} from '../controllers/collaborationController.js';
import { requireDatabase } from '../middleware/dbCheck.js';
import { handleValidation } from '../middleware/validate.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(requireDatabase, authRateLimiter);

router.get(
  '/:token',
  [param('token').trim().isLength({ min: 24, max: 120 }).withMessage('Invalid invitation token.')],
  handleValidation,
  getClientPortalProject
);

router.post(
  '/:token/answers',
  [
    param('token').trim().isLength({ min: 24, max: 120 }).withMessage('Invalid invitation token.'),
    body('questionId').trim().notEmpty().withMessage('Question ID is required.'),
    body('answerText').isString().isLength({ min: 1, max: 5000 }).withMessage('Please enter an answer.'),
    body('comment').optional({ values: 'falsy' }).isString().isLength({ max: 1000 }),
    body('clientName').optional({ values: 'falsy' }).isString().isLength({ max: 120 }),
  ],
  handleValidation,
  submitClientAnswer
);

router.post(
  '/:token/requirements/:reqId/approval',
  [
    param('token').trim().isLength({ min: 24, max: 120 }).withMessage('Invalid invitation token.'),
    param('reqId').trim().notEmpty().withMessage('Requirement ID is required.'),
    body('status').isIn(['Approved', 'Changes Requested']).withMessage('Invalid approval decision.'),
    body('clientName').optional({ values: 'falsy' }).isString().isLength({ max: 120 }),
    body('comment').optional({ values: 'falsy' }).isString().isLength({ max: 1000 }),
  ],
  handleValidation,
  submitRequirementApproval
);

export default router;
