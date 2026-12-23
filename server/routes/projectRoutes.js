import express from 'express';
import {
  createProject,
  getProjects,
  getDashboardStats,
  getProjectById,
  updateProject,
  deleteProject,
  markPdfExported,
} from '../controllers/projectController.js';
import {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from '../controllers/questionController.js';
import { createAnswer, updateAnswer } from '../controllers/answerController.js';
import { getBrief, updateBrief, approveBrief } from '../controllers/briefController.js';
import { updateDeliverables } from '../controllers/deliverableController.js';
import { getRevisions, createRevision } from '../controllers/revisionController.js';
import { protect } from '../middleware/auth.js';
import { requireDatabase } from '../middleware/dbCheck.js';
import { handleValidation } from '../middleware/validate.js';
import {
  createProjectValidator,
  updateProjectValidator,
  projectIdParamValidator,
  projectIdRouteValidator,
  createQuestionValidator,
  updateQuestionValidator,
  createAnswerValidator,
  updateAnswerValidator,
  updateDeliverablesValidator,
} from '../utils/validators.js';

const router = express.Router();

router.use(requireDatabase, protect);

// Dashboard stats (must be defined before /:id)
router.get('/dashboard/stats', getDashboardStats);

// Project CRUD
router.post('/', createProjectValidator, handleValidation, createProject);
router.get('/', getProjects);
router.get('/:id', projectIdParamValidator, handleValidation, getProjectById);
router.put('/:id', updateProjectValidator, handleValidation, updateProject);
router.delete('/:id', projectIdParamValidator, handleValidation, deleteProject);

// PDF export tracking
router.post('/:projectId/pdf-exported', projectIdRouteValidator, handleValidation, markPdfExported);

// Questions CRUD
router.get('/:projectId/questions', projectIdRouteValidator, handleValidation, getQuestions);
router.post('/:projectId/questions', createQuestionValidator, handleValidation, createQuestion);
router.put('/:projectId/questions/:questionId', updateQuestionValidator, handleValidation, updateQuestion);
router.delete('/:projectId/questions/:questionId', projectIdRouteValidator, handleValidation, deleteQuestion);

// Client Answers
router.post('/:projectId/answers', createAnswerValidator, handleValidation, createAnswer);
router.put('/:projectId/answers/:answerId', updateAnswerValidator, handleValidation, updateAnswer);

// Brief Document & Approval
router.get('/:projectId/brief', projectIdRouteValidator, handleValidation, getBrief);
router.put('/:projectId/brief', projectIdRouteValidator, handleValidation, updateBrief);
router.post('/:projectId/approve', projectIdRouteValidator, handleValidation, approveBrief);

// Deliverables Checklist
router.put('/:projectId/deliverables', updateDeliverablesValidator, handleValidation, updateDeliverables);

// Revision History
router.get('/:projectId/revisions', projectIdRouteValidator, handleValidation, getRevisions);
router.post('/:projectId/revisions', projectIdRouteValidator, handleValidation, createRevision);

export default router;
