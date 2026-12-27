import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { runRequirementValidation, computeCompletenessScore } from '../services/validationService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export async function getValidation(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id })
      .select('validation validationHistory')
      .lean();
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    return sendSuccess(res, {
      message: 'Validation results retrieved.',
      data: {
        validation: project.validation || { mode: 'none', completenessScore: 0, conflicts: [], dependencies: [], categoryScores: [] },
        validationHistory: project.validationHistory || [],
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function runValidation(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const result = await runRequirementValidation(project);
    project.validation = result;

    if (!Array.isArray(project.validationHistory)) project.validationHistory = [];
    project.validationHistory.unshift({
      id: makeId('vh'),
      mode: result.mode,
      model: result.model,
      completenessScore: result.completenessScore,
      conflictsCount: result.conflicts.length,
      unresolvedConflictsCount: result.conflicts.filter((c) => c.resolutionStatus === 'Unresolved').length,
      dependenciesCount: result.dependencies.length,
      notice: result.notice,
      validatedAt: result.validatedAt,
    });
    if (project.validationHistory.length > 30) {
      project.validationHistory = project.validationHistory.slice(0, 30);
    }

    await project.save();

    return sendSuccess(res, {
      message:
        result.mode === 'gemini'
          ? `Advanced validation completed with Google Gemini AI (${result.model}).`
          : 'Validation completed using conservative rule-based fallback mode.',
      data: {
        validation: project.validation,
        validationHistory: project.validationHistory,
        project,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateConflictStatus(req, res, next) {
  try {
    const { projectId, conflictId } = req.params;
    const { resolutionStatus, resolutionNote = '' } = req.body;

    if (!['Unresolved', 'Resolved'].includes(resolutionStatus)) {
      return sendError(res, {
        status: 400,
        code: 'INVALID_STATUS',
        message: 'Resolution status must be Unresolved or Resolved.',
      });
    }

    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const conflict = (project.validation?.conflicts || []).find((c) => c.id === conflictId);
    if (!conflict) {
      return sendError(res, { status: 404, code: 'CONFLICT_NOT_FOUND', message: 'Conflict record not found.' });
    }

    conflict.resolutionStatus = resolutionStatus;
    conflict.resolutionNote = String(resolutionNote || '').trim().slice(0, 600);
    conflict.resolvedAt = resolutionStatus === 'Resolved' ? new Date() : null;

    // Recalculate completeness score transparently after conflict resolution
    const updatedScore = computeCompletenessScore(project, {
      conflicts: project.validation.conflicts,
      dependencies: project.validation.dependencies,
    });
    project.validation.completenessScore = updatedScore.overall;
    project.validation.categoryScores = updatedScore.categories;

    await project.save();

    return sendSuccess(res, {
      message: `Conflict marked as ${resolutionStatus}.`,
      data: { validation: project.validation },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateDependencyStatus(req, res, next) {
  try {
    const { projectId, dependencyId } = req.params;
    const { status } = req.body;

    if (!['Unresolved', 'Confirmed', 'Resolved', 'Dismissed'].includes(status)) {
      return sendError(res, { status: 400, code: 'INVALID_STATUS', message: 'Invalid dependency status.' });
    }

    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const dep = (project.validation?.dependencies || []).find((d) => d.id === dependencyId);
    if (!dep) {
      return sendError(res, { status: 404, code: 'DEPENDENCY_NOT_FOUND', message: 'Dependency not found.' });
    }

    dep.status = status;

    const updatedScore = computeCompletenessScore(project, {
      conflicts: project.validation.conflicts,
      dependencies: project.validation.dependencies,
    });
    project.validation.completenessScore = updatedScore.overall;
    project.validation.categoryScores = updatedScore.categories;

    await project.save();

    return sendSuccess(res, {
      message: `Dependency status updated to ${status}.`,
      data: { validation: project.validation },
    });
  } catch (err) {
    return next(err);
  }
}
