import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export async function getQuestions(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id })
      .select('projectName questions answers')
      .lean();

    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return sendSuccess(res, {
      message: 'Clarification questions retrieved.',
      data: {
        questions: project.questions || [],
        answers: project.answers || [],
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createQuestion(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const {
      questionText,
      relatedRequirement = 'Custom Clarification',
      relatedRequirementId = '',
      relatedStatus = 'General',
      reasonForAsking = 'Added manually for client clarification.',
      priority = 'Medium',
    } = req.body;

    const newQuestion = {
      id: makeId('q'),
      questionText: questionText.trim(),
      relatedRequirement: relatedRequirement.trim(),
      relatedRequirementId,
      relatedStatus,
      reasonForAsking: reasonForAsking.trim(),
      priority,
      answerStatus: 'Pending',
      isCustom: true,
    };

    project.questions.push(newQuestion);
    if (project.status === 'Analyzed') {
      project.status = 'Awaiting Clarification';
    }
    await project.save();

    return sendSuccess(res, {
      status: 201,
      message: 'Clarification question added.',
      data: { question: newQuestion, questions: project.questions },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateQuestion(req, res, next) {
  try {
    const { projectId, questionId } = req.params;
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
        message: 'Question not found.',
      });
    }

    const { questionText, relatedRequirement, reasonForAsking, priority, answerStatus } = req.body;
    if (questionText !== undefined) question.questionText = questionText.trim();
    if (relatedRequirement !== undefined) question.relatedRequirement = relatedRequirement.trim();
    if (reasonForAsking !== undefined) question.reasonForAsking = reasonForAsking.trim();
    if (priority !== undefined) question.priority = priority;
    if (answerStatus !== undefined) question.answerStatus = answerStatus;

    await project.save();

    return sendSuccess(res, {
      message: 'Question updated successfully.',
      data: { question, questions: project.questions },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteQuestion(req, res, next) {
  try {
    const { projectId, questionId } = req.params;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const initialLength = project.questions.length;
    project.questions = project.questions.filter((q) => q.id !== questionId);

    if (project.questions.length === initialLength) {
      return sendError(res, {
        status: 404,
        code: 'QUESTION_NOT_FOUND',
        message: 'Question not found.',
      });
    }

    await project.save();

    return sendSuccess(res, {
      message: 'Question deleted successfully.',
      data: { questions: project.questions },
    });
  } catch (err) {
    return next(err);
  }
}
