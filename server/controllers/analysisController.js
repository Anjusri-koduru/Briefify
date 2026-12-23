import { Project } from '../models/Project.js';
import { analyzeProjectRequest } from '../services/aiService.js';
import { buildBriefFromProject, buildDeliverablesFromAnalysis } from '../services/briefBuilder.js';
import { buildProjectSnapshot } from '../utils/diffHelper.js';
import { recordRevisionSnapshot } from './projectController.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export async function analyzeProject(req, res, next) {
  try {
    const { projectId } = req.params;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });

    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);

    const { analysis, questions } = await analyzeProjectRequest({
      originalRequest: project.originalRequest,
      projectName: project.projectName,
      category: project.category,
    });

    project.analysis = analysis;

    // Preserve any user-created custom questions if re-analyzing
    const customQuestions = (project.questions || []).filter((q) => q.isCustom);
    project.questions = [...questions, ...customQuestions];

    // Build deliverables checklist strictly separating Confirmed / To Be Confirmed / Suggested
    const existingCustomDeliverables = (project.deliverables || []).filter((d) => d.isCustom);
    project.deliverables = [...buildDeliverablesFromAnalysis(analysis), ...existingCustomDeliverables];

    // Generate structured brief without inventing scope
    project.brief = buildBriefFromProject(project);

    project.status =
      project.questions.some((q) => q.answerStatus === 'Pending')
        ? 'Awaiting Clarification'
        : 'Analyzed';

    const modeLabel =
      analysis.mode === 'gemini'
        ? 'Google Gemini AI analysis completed'
        : 'Rule-based fallback analysis completed (GEMINI_API_KEY not configured)';

    await recordRevisionSnapshot(project, req.user._id, previousSnapshot, modeLabel);
    await project.save();

    return sendSuccess(res, {
      message: modeLabel,
      data: {
        project,
        mode: analysis.mode,
        notice: analysis.notice,
      },
    });
  } catch (err) {
    return next(err);
  }
}
