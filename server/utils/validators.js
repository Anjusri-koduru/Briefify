import { body, param } from 'express-validator';

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must include at least one letter.')
    .matches(/\d/)
    .withMessage('Password must include at least one number.'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== undefined && value !== req.body.password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

export const createProjectValidator = [
  body('projectName')
    .trim()
    .notEmpty()
    .withMessage('Project name is required.')
    .isLength({ min: 2, max: 150 })
    .withMessage('Project name must be between 2 and 150 characters.'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Project category is required.')
    .isLength({ max: 80 })
    .withMessage('Category cannot exceed 80 characters.'),
  body('originalRequest')
    .notEmpty()
    .withMessage('Original client request is required.')
    .isString()
    .isLength({ min: 15, max: 15000 })
    .withMessage('Original client request must be between 15 and 15,000 characters.'),
  body('clientName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Client name cannot exceed 120 characters.'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Project description cannot exceed 2,000 characters.'),
];

export const updateProjectValidator = [
  param('id').isMongoId().withMessage('Invalid project ID.'),
  body('projectName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Project name cannot be empty.')
    .isLength({ max: 150 }),
  body('category').optional().trim().notEmpty().isLength({ max: 80 }),
  body('clientName').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  body('status')
    .optional()
    .isIn(['Draft', 'Analyzed', 'Awaiting Clarification', 'Ready for Review', 'Approved'])
    .withMessage('Invalid project status.'),
];

export const projectIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid project ID.'),
];

export const projectIdRouteValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
];

export const createQuestionValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
  body('questionText')
    .trim()
    .notEmpty()
    .withMessage('Question text is required.')
    .isLength({ min: 5, max: 600 })
    .withMessage('Question text must be between 5 and 600 characters.'),
  body('relatedRequirement').optional().trim().isLength({ max: 200 }),
  body('reasonForAsking').optional().trim().isLength({ max: 600 }),
  body('priority')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('Priority must be High, Medium, or Low.'),
];

export const updateQuestionValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
  param('questionId').notEmpty().withMessage('Question ID is required.'),
  body('questionText').optional().trim().isLength({ min: 5, max: 600 }),
  body('relatedRequirement').optional().trim().isLength({ max: 200 }),
  body('reasonForAsking').optional().trim().isLength({ max: 600 }),
  body('priority').optional().isIn(['High', 'Medium', 'Low']),
  body('answerStatus').optional().isIn(['Pending', 'Answered', 'Resolved']),
];

export const createAnswerValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
  body('questionId').trim().notEmpty().withMessage('Question ID is required.'),
  body('answerText')
    .notEmpty()
    .withMessage('Answer text is required.')
    .isString()
    .isLength({ min: 1, max: 5000 })
    .withMessage('Answer text must be between 1 and 5,000 characters.'),
  body('reclassifyToConfirmed').optional().isBoolean(),
  body('resolved').optional().isBoolean(),
];

export const updateAnswerValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
  param('answerId').notEmpty().withMessage('Answer ID is required.'),
  body('answerText')
    .optional()
    .isString()
    .isLength({ min: 1, max: 5000 }),
  body('resolved').optional().isBoolean(),
  body('reclassifyToConfirmed').optional().isBoolean(),
];

export const updateDeliverablesValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID.'),
  body('deliverables').isArray().withMessage('Deliverables must be an array.'),
];
