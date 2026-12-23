import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { buildBriefFromProject } from '../services/briefBuilder.js';
import { buildProjectSnapshot } from '../utils/diffHelper.js';
import { recordRevisionSnapshot } from './projectController.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Safely records client answer as new evidence.
 * Reclassifies an Unclear or Missing requirement to Confirmed ONLY when
 * the user explicitly opts in (answer provides sufficient clarity).
 * Never silently alters the original client request.
 */
function applyEvidenceToRequirement(project, question, answerText, reclassifyToConfirmed) {
  let previousStatus = question.relatedStatus || 'General';
  let updatedStatus = previousStatus;
  const relId = question.relatedRequirementId;

  if (!relId || !reclassifyToConfirmed) {
    return { previousStatus, updatedStatus };
  }

  const unclearIdx = project.analysis.unclear.findIndex((u) => u.id === relId);
  if (unclearIdx !== -1) {
    const item = project.analysis.unclear[unclearIdx];
    previousStatus = 'Unclear';
    updatedStatus = 'Confirmed';
    project.analysis.confirmed.push({
      id: item.id,
      title: item.title,
      description: `Clarified by client answer: "${answerText.trim()}" (Original phrase: "${item.originalPhrase}")`,
      category: item.category || 'Clarified',
      sourceQuote: answerText.trim(),
      sourceType: 'client_answer',
      evidenceVerified: true,
      status: 'Confirmed',
      edited: true,
      editHistory: [
        {
          previousTitle: item.title,
          previousDescription: item.whyUnclear,
          note: `Reclassified from Unclear to Confirmed using recorded client answer.`,
          editedAt: new Date(),
        },
      ],
    });
    project.analysis.unclear.splice(unclearIdx, 1);
    return { previousStatus, updatedStatus };
  }

  const missingIdx = project.analysis.missing.findIndex((m) => m.id === relId);
  if (missingIdx !== -1) {
    const item = project.analysis.missing[missingIdx];
    previousStatus = 'Missing';
    updatedStatus = 'Confirmed';
    project.analysis.confirmed.push({
      id: item.id,
      title: item.field,
      description: `Provided by client clarification: "${answerText.trim()}"`,
      category: item.category || 'Clarified',
      sourceQuote: answerText.trim(),
      sourceType: 'client_answer',
      evidenceVerified: true,
      status: 'Confirmed',
      edited: true,
      editHistory: [
        {
          previousTitle: item.field,
          previousDescription: item.whyItMatters,
          note: `Reclassified from Missing to Confirmed using recorded client answer.`,
          editedAt: new Date(),
        },
      ],
    });
    project.analysis.missing.splice(missingIdx, 1);
    return { previousStatus, updatedStatus };
  }

  return { previousStatus, updatedStatus };
}

export async function createAnswer(req, res, next) {
  try {
    const { projectId } = req.params;
    const { questionId, answerText, resolved = false, reclassifyToConfirmed = false } = req.body;

    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const question = project.questions.find((q) => q.id === questionId);
    if (!question) {
      return sendError(res, {
        status: 404,
        code: 'QUESTION_NOT_FOUND',
        message: 'Clarification question not found.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);

    const { previousStatus, updatedStatus } = applyEvidenceToRequirement(
      project,
      question,
      answerText,
      Boolean(reclassifyToConfirmed)
    );

    const existingAnswer = project.answers.find((a) => a.questionId === questionId);
    let savedAnswer;

    if (existingAnswer) {
      existingAnswer.answerText = answerText;
      existingAnswer.resolved = Boolean(resolved);
      existingAnswer.previousStatus = existingAnswer.previousStatus || previousStatus;
      existingAnswer.updatedStatus = updatedStatus;
      existingAnswer.answeredAt = new Date();
      savedAnswer = existingAnswer;
    } else {
      savedAnswer = {
        id: makeId('ans'),
        questionId,
        questionText: question.questionText,
        answerText, // exact client answer preserved
        relatedRequirementId: question.relatedRequirementId || '',
        relatedRequirementTitle: question.relatedRequirement || '',
        previousStatus,
        updatedStatus,
        resolved: Boolean(resolved),
        answeredAt: new Date(),
      };
      project.answers.push(savedAnswer);
    }

    question.answerStatus = resolved ? 'Resolved' : 'Answered';
    if (updatedStatus === 'Confirmed') {
      question.relatedStatus = 'Confirmed';
    }

    // Refresh pending clarifications & functional list on brief without touching custom notes
    const refreshed = buildBriefFromProject(project);
    project.brief.pendingClarifications = refreshed.pendingClarifications;
    project.brief.functionalRequirements = refreshed.functionalRequirements;

    const allResolved = project.questions.length > 0 && project.questions.every((q) => q.answerStatus !== 'Pending');
    if (allResolved && project.status === 'Awaiting Clarification') {
      project.status = 'Ready for Review';
    }

    const note =
      updatedStatus !== previousStatus
        ? `Client answer saved; "${question.relatedRequirement}" reclassified from ${previousStatus} to ${updatedStatus}`
        : `Client answer saved for "${question.relatedRequirement || question.questionText}"`;

    await recordRevisionSnapshot(project, req.user._id, previousSnapshot, note);
    await project.save();

    return sendSuccess(res, {
      status: 201,
      message: 'Client answer recorded successfully.',
      data: { answer: savedAnswer, project },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAnswer(req, res, next) {
  try {
    const { projectId, answerId } = req.params;
    const { answerText, resolved, reclassifyToConfirmed = false } = req.body;

    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const answer = project.answers.find((a) => a.id === answerId);
    if (!answer) {
      return sendError(res, {
        status: 404,
        code: 'ANSWER_NOT_FOUND',
        message: 'Answer not found.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);

    if (answerText !== undefined) answer.answerText = answerText;
    if (resolved !== undefined) answer.resolved = Boolean(resolved);
    answer.answeredAt = new Date();

    const question = project.questions.find((q) => q.id === answer.questionId);
    if (question) {
      if (resolved !== undefined) {
        question.answerStatus = resolved ? 'Resolved' : 'Answered';
      }
      if (reclassifyToConfirmed) {
        const { updatedStatus } = applyEvidenceToRequirement(project, question, answer.answerText, true);
        answer.updatedStatus = updatedStatus;
        question.relatedStatus = updatedStatus;
      }
    }

    const refreshed = buildBriefFromProject(project);
    project.brief.pendingClarifications = refreshed.pendingClarifications;
    project.brief.functionalRequirements = refreshed.functionalRequirements;

    await recordRevisionSnapshot(
      project,
      req.user._id,
      previousSnapshot,
      `Updated client answer for "${answer.relatedRequirementTitle || 'clarification'}"`
    );
    await project.save();

    return sendSuccess(res, {
      message: 'Client answer updated successfully.',
      data: { answer, project },
    });
  } catch (err) {
    return next(err);
  }
}
