import { Project } from '../models/Project.js';
import { buildBriefFromProject } from '../services/briefBuilder.js';
import { buildProjectSnapshot } from '../utils/diffHelper.js';
import { recordRevisionSnapshot } from './projectController.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export async function getBrief(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id }).lean();
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return sendSuccess(res, {
      message: 'Project brief retrieved successfully.',
      data: {
        brief: project.brief,
        originalRequest: project.originalRequest,
        analysis: project.analysis,
        deliverables: project.deliverables,
        answers: project.answers,
        questions: project.questions,
        status: project.status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateBrief(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);

    if (req.body.regenerate === true) {
      const rebuilt = buildBriefFromProject(project);
      project.brief = rebuilt;
    } else {
      const allowedFields = [
        'title',
        'overview',
        'objectives',
        'functionalRequirements',
        'nonFunctionalRequirements',
        'clientResponsibilities',
        'developerResponsibilities',
        'timelineAndConstraints',
        'pendingClarifications',
        'suggestions',
        'customNotes',
      ];
      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          project.brief[field] = req.body[field];
        }
      }
      project.brief.lastEditedAt = new Date();
    }

    await recordRevisionSnapshot(
      project,
      req.user._id,
      previousSnapshot,
      req.body.regenerate ? 'Project brief regenerated from latest evidence' : 'Project brief document edited'
    );
    await project.save();

    return sendSuccess(res, {
      message: 'Project brief saved successfully.',
      data: { brief: project.brief, project },
    });
  } catch (err) {
    return next(err);
  }
}

export async function approveBrief(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const unclearCount = (project.analysis?.unclear || []).length;
    const missingCount = (project.analysis?.missing || []).length;
    const pendingQuestionsCount = (project.questions || []).filter((q) => q.answerStatus === 'Pending').length;
    const unresolvedCount = unclearCount + missingCount;

    const { unresolvedAcknowledged = false, note = '' } = req.body;

    if ((unresolvedCount > 0 || pendingQuestionsCount > 0) && !unresolvedAcknowledged) {
      return sendError(res, {
        status: 400,
        code: 'ACKNOWLEDGEMENT_REQUIRED',
        message:
          'Please acknowledge all unresolved Unclear/Missing items and pending questions before approving this brief.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);

    // Core principle: Approval NEVER converts Missing or Unclear items into Confirmed!
    project.brief.approvalStatus = 'Approved';
    project.brief.approvedAt = new Date();
    project.brief.unresolvedAcknowledged = Boolean(unresolvedAcknowledged);
    project.brief.acknowledgedUnresolvedCount = unresolvedCount;
    project.status = 'Approved';

    const approvalNote =
      note.trim() ||
      `Brief approved after human review (${project.analysis?.confirmed?.length || 0} confirmed, ${unresolvedCount} unresolved acknowledged)`;

    await recordRevisionSnapshot(project, req.user._id, previousSnapshot, approvalNote, true);
    await project.save();

    return sendSuccess(res, {
      message: 'Project brief approved and archived as an immutable revision snapshot.',
      data: { project },
    });
  } catch (err) {
    return next(err);
  }
}
