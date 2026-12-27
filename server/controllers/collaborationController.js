import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { recordRevisionSnapshot } from './projectController.js';
import { buildProjectSnapshot } from '../utils/diffHelper.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function pushAudit(project, action, actor, detail) {
  if (!project.shareAccess) project.shareAccess = {};
  if (!Array.isArray(project.shareAccess.auditLog)) project.shareAccess.auditLog = [];
  project.shareAccess.auditLog.unshift({
    id: makeId('aud'),
    action,
    actor: actor || 'System',
    detail: detail || '',
    createdAt: new Date(),
  });
  if (project.shareAccess.auditLog.length > 100) {
    project.shareAccess.auditLog = project.shareAccess.auditLog.slice(0, 100);
  }
}

function pushNotification(project, type, message, actor = '', relatedId = '') {
  if (!Array.isArray(project.ownerNotifications)) project.ownerNotifications = [];
  project.ownerNotifications.unshift({
    id: makeId('ntf'),
    type,
    message,
    actor,
    relatedId,
    read: false,
    createdAt: new Date(),
  });
  if (project.ownerNotifications.length > 60) {
    project.ownerNotifications = project.ownerNotifications.slice(0, 60);
  }
}

async function resolveSharedProject(rawToken) {
  const cleanToken = String(rawToken || '').trim();
  if (cleanToken.length < 24) {
    return { error: { status: 404, code: 'INVALID_INVITE', message: 'This invitation link is invalid.' } };
  }

  const tokenHash = hashToken(cleanToken);
  const project = await Project.findOne({ 'shareAccess.tokenHash': tokenHash }).select('+shareAccess.tokenHash');

  if (!project) {
    return { error: { status: 404, code: 'INVALID_INVITE', message: 'This invitation link is invalid or has been replaced.' } };
  }

  if (!project.shareAccess?.enabled || project.shareAccess?.revokedAt) {
    return {
      error: {
        status: 403,
        code: 'INVITE_REVOKED',
        message: 'Access to this project has been revoked by the project owner.',
      },
    };
  }

  if (project.shareAccess?.expiresAt && new Date(project.shareAccess.expiresAt).getTime() < Date.now()) {
    return {
      error: {
        status: 410,
        code: 'INVITE_EXPIRED',
        message: 'This invitation link has expired. Ask the project owner to generate a new link.',
      },
    };
  }

  return { project };
}

function serializeClientView(project) {
  const sharedReports = (project.scopeChangeReports || []).filter((r) => Boolean(r.sharedWithClient));
  const confirmed = (project.analysis?.confirmed || []).map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    category: c.category,
    sourceQuote: c.sourceQuote,
    sourceType: c.sourceType,
    status: c.status,
    clientApproval: c.clientApproval || {
      status: 'Pending Approval',
      clientName: '',
      comment: '',
      decidedAt: null,
      history: [],
    },
  }));

  const approvedCount = confirmed.filter((c) => c.clientApproval?.status === 'Approved').length;
  const changesRequestedCount = confirmed.filter((c) => c.clientApproval?.status === 'Changes Requested').length;

  return {
    projectName: project.projectName,
    category: project.category,
    description: project.description || '',
    clientName: project.shareAccess?.clientLabel || project.clientName || '',
    status: project.status,
    currentVersion: project.currentVersion || 1,
    originalRequest: project.originalRequest,
    expiresAt: project.shareAccess?.expiresAt || null,
    confirmed,
    unclear: (project.analysis?.unclear || []).map((u) => ({
      id: u.id,
      title: u.title,
      originalPhrase: u.originalPhrase,
      whyUnclear: u.whyUnclear,
      informationNeeded: u.informationNeeded,
      category: u.category,
      status: u.status,
    })),
    missing: (project.analysis?.missing || []).map((m) => ({
      id: m.id,
      field: m.field,
      whyItMatters: m.whyItMatters,
      category: m.category,
      status: m.status,
    })),
    deliverables: (project.deliverables || []).map((d) => ({
      id: d.id,
      title: d.title,
      description: d.description,
      sourceEvidence: d.sourceEvidence,
      classification: d.classification,
      completionStatus: d.completionStatus,
    })),
    questions: (project.questions || []).map((q) => ({
      id: q.id,
      questionText: q.questionText,
      relatedRequirement: q.relatedRequirement,
      reasonForAsking: q.reasonForAsking,
      priority: q.priority,
      answerStatus: q.answerStatus,
    })),
    answers: (project.answers || []).map((a) => ({
      id: a.id,
      questionId: a.questionId,
      questionText: a.questionText,
      answerText: a.answerText,
      comment: a.comment || '',
      source: a.source || 'owner',
      submittedBy: a.submittedBy || '',
      reviewStatus: a.reviewStatus || 'Pending',
      answeredAt: a.answeredAt,
    })),
    brief: {
      title: project.brief?.title || `${project.projectName} — Project Requirements Document`,
      overview: project.brief?.overview || '',
      objectives: project.brief?.objectives || '',
      functionalRequirements: project.brief?.functionalRequirements || [],
      nonFunctionalRequirements: project.brief?.nonFunctionalRequirements || [],
      clientResponsibilities: project.brief?.clientResponsibilities || [],
      developerResponsibilities: project.brief?.developerResponsibilities || [],
      timelineAndConstraints: project.brief?.timelineAndConstraints || '',
      pendingClarifications: project.brief?.pendingClarifications || [],
      suggestions: project.brief?.suggestions || [],
      approvalStatus: project.brief?.approvalStatus || 'Pending Review',
      approvedAt: project.brief?.approvedAt || null,
    },
    approvalProgress: {
      total: confirmed.length,
      approved: approvedCount,
      changesRequested: changesRequestedCount,
      pending: Math.max(0, confirmed.length - approvedCount - changesRequestedCount),
    },
    sharedScopeChangeReports: sharedReports,
  };
}

// ---------- OWNER ENDPOINTS (Authenticated + Ownership Verified) ----------

export async function getShareSettings(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id }).lean();
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const share = project.shareAccess || {};
    const expired = share.expiresAt && new Date(share.expiresAt).getTime() < Date.now();
    const confirmed = project.analysis?.confirmed || [];
    const approved = confirmed.filter((c) => c.clientApproval?.status === 'Approved').length;
    const changesRequested = confirmed.filter((c) => c.clientApproval?.status === 'Changes Requested').length;

    return sendSuccess(res, {
      message: 'Share settings retrieved.',
      data: {
        shareAccess: {
          enabled: Boolean(share.enabled && !share.revokedAt && !expired),
          expired: Boolean(expired),
          revokedAt: share.revokedAt || null,
          tokenPreview: share.tokenPreview || '',
          clientLabel: share.clientLabel || '',
          expiresAt: share.expiresAt || null,
          createdAt: share.createdAt || null,
          auditLog: share.auditLog || [],
        },
        approvalProgress: {
          total: confirmed.length,
          approved,
          changesRequested,
          pending: Math.max(0, confirmed.length - approved - changesRequested),
        },
        notifications: project.ownerNotifications || [],
        unreadNotifications: (project.ownerNotifications || []).filter((n) => !n.read).length,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createOrRotateShareLink(req, res, next) {
  try {
    const { expiresInDays = 7, expiresAt = null, clientLabel = '' } = req.body;
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const tokenPreview = `${rawToken.slice(0, 6)}••••${rawToken.slice(-4)}`;

    let resolvedExpiry;
    if (expiresAt) {
      const parsed = new Date(expiresAt);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        return sendError(res, {
          status: 400,
          code: 'INVALID_EXPIRY',
          message: 'Expiry date must be a valid future date and time.',
        });
      }
      resolvedExpiry = parsed;
    } else {
      const days = Math.min(90, Math.max(1, Number(expiresInDays) || 7));
      resolvedExpiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    project.shareAccess = {
      ...(project.shareAccess?.toObject ? project.shareAccess.toObject() : project.shareAccess || {}),
      enabled: true,
      tokenHash,
      tokenPreview,
      clientLabel: String(clientLabel || project.clientName || '').trim().slice(0, 120),
      expiresAt: resolvedExpiry,
      revokedAt: null,
      createdAt: new Date(),
    };

    pushAudit(
      project,
      'share_created',
      req.user.name || 'Owner',
      `Generated client portal invitation link (expires ${resolvedExpiry.toISOString().slice(0, 10)})`
    );
    pushNotification(
      project,
      'share_created',
      `Secure client share link created${clientLabel ? ` for ${clientLabel}` : ''}.`,
      req.user.name || 'Owner'
    );

    await project.save();

    return sendSuccess(res, {
      status: 201,
      message: 'Secure client invitation link generated. Copy and share it securely — it is only shown once.',
      data: {
        token: rawToken,
        sharePath: `/client-portal/${rawToken}`,
        expiresAt: resolvedExpiry,
        tokenPreview,
        clientLabel: project.shareAccess.clientLabel,
        auditLog: project.shareAccess.auditLog,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function revokeShareLink(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    project.shareAccess.enabled = false;
    project.shareAccess.revokedAt = new Date();
    project.shareAccess.tokenHash = '';

    pushAudit(project, 'share_revoked', req.user.name || 'Owner', 'Revoked client portal access link.');
    pushNotification(project, 'share_revoked', 'Client portal access was revoked.', req.user.name || 'Owner');

    await project.save();

    return sendSuccess(res, {
      message: 'Shared access revoked. Existing client links can no longer access this project.',
      data: {
        shareAccess: {
          enabled: false,
          revokedAt: project.shareAccess.revokedAt,
          tokenPreview: '',
          auditLog: project.shareAccess.auditLog,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationsRead(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    for (const n of project.ownerNotifications || []) {
      n.read = true;
    }
    await project.save();

    return sendSuccess(res, {
      message: 'Notifications marked as read.',
      data: { notifications: project.ownerNotifications, unreadNotifications: 0 },
    });
  } catch (err) {
    return next(err);
  }
}

export async function reviewClientAnswer(req, res, next) {
  try {
    const { projectId, answerId } = req.params;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const answer = project.answers.find((a) => a.id === answerId);
    if (!answer) {
      return sendError(res, { status: 404, code: 'ANSWER_NOT_FOUND', message: 'Answer not found.' });
    }

    answer.reviewStatus = 'Reviewed';
    answer.reviewedAt = new Date();

    const question = project.questions.find((q) => q.id === answer.questionId);
    if (question) {
      question.answerStatus = 'Reviewed';
    }

    pushAudit(
      project,
      'answer_reviewed',
      req.user.name || 'Owner',
      `Reviewed client response for "${answer.relatedRequirementTitle || answer.questionText.slice(0, 50)}"`
    );

    await project.save();

    return sendSuccess(res, {
      message: 'Client response marked as reviewed.',
      data: { answer, project },
    });
  } catch (err) {
    return next(err);
  }
}

// ---------- CLIENT PORTAL ENDPOINTS (Scoped strictly by valid invite token) ----------

export async function getClientPortalProject(req, res, next) {
  try {
    const { project, error } = await resolveSharedProject(req.params.token);
    if (error) {
      return sendError(res, error);
    }

    return sendSuccess(res, {
      message: 'Shared project brief loaded.',
      data: { portal: serializeClientView(project) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitClientAnswer(req, res, next) {
  try {
    const { project, error } = await resolveSharedProject(req.params.token);
    if (error) {
      return sendError(res, error);
    }

    const { questionId, answerText, comment = '', clientName = '' } = req.body;
    const question = project.questions.find((q) => q.id === questionId);
    if (!question) {
      return sendError(res, { status: 404, code: 'QUESTION_NOT_FOUND', message: 'Clarification question not found.' });
    }

    const actorName = String(clientName || project.shareAccess?.clientLabel || project.clientName || 'Client').trim().slice(0, 120);
    const previousSnapshot = buildProjectSnapshot(project);

    const existing = project.answers.find((a) => a.questionId === questionId);
    let savedAnswer;
    if (existing) {
      existing.answerText = answerText;
      existing.comment = String(comment || '').trim();
      existing.source = 'client';
      existing.submittedBy = actorName;
      existing.reviewStatus = 'Pending';
      existing.answeredAt = new Date();
      savedAnswer = existing;
    } else {
      savedAnswer = {
        id: makeId('ans'),
        questionId,
        questionText: question.questionText,
        answerText,
        comment: String(comment || '').trim(),
        source: 'client',
        submittedBy: actorName,
        reviewStatus: 'Pending',
        relatedRequirementId: question.relatedRequirementId || '',
        relatedRequirementTitle: question.relatedRequirement || '',
        previousStatus: question.relatedStatus || 'General',
        updatedStatus: question.relatedStatus || 'General',
        resolved: false,
        answeredAt: new Date(),
      };
      project.answers.push(savedAnswer);
    }

    // Never auto-reclassify requirements from client submission — owner reviews first!
    question.answerStatus = 'Answered';

    pushAudit(
      project,
      'client_answer',
      actorName,
      `Submitted clarification response for "${question.relatedRequirement || question.questionText.slice(0, 60)}"`
    );
    pushNotification(
      project,
      'client_answer',
      `${actorName} submitted a clarification answer for "${question.relatedRequirement || 'a question'}".`,
      actorName,
      savedAnswer.id
    );

    await recordRevisionSnapshot(
      project,
      project.userId,
      previousSnapshot,
      `Client clarification submitted by ${actorName}`,
      false,
      { userId: null, name: actorName, role: 'client' }
    );
    await project.save();

    return sendSuccess(res, {
      status: 201,
      message: 'Your response has been saved and the project owner has been notified.',
      data: { answer: savedAnswer, portal: serializeClientView(project) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitRequirementApproval(req, res, next) {
  try {
    const { project, error } = await resolveSharedProject(req.params.token);
    if (error) {
      return sendError(res, error);
    }

    const { reqId } = req.params;
    const { status, clientName = '', comment = '' } = req.body;

    if (!['Approved', 'Changes Requested'].includes(status)) {
      return sendError(res, {
        status: 400,
        code: 'INVALID_STATUS',
        message: 'Approval decision must be Approved or Changes Requested.',
      });
    }

    const reqItem = (project.analysis?.confirmed || []).find((c) => c.id === reqId);
    if (!reqItem) {
      return sendError(res, {
        status: 404,
        code: 'REQUIREMENT_NOT_FOUND',
        message: 'Confirmed requirement not found.',
      });
    }

    if (status === 'Changes Requested' && !String(comment || '').trim()) {
      return sendError(res, {
        status: 400,
        code: 'COMMENT_REQUIRED',
        message: 'Please provide a comment explaining what changes are requested.',
      });
    }

    const actorName = String(clientName || project.shareAccess?.clientLabel || project.clientName || 'Client').trim().slice(0, 120);
    const now = new Date();
    const cleanComment = String(comment || '').trim().slice(0, 1000);

    if (!reqItem.clientApproval) {
      reqItem.clientApproval = { status: 'Pending Approval', clientName: '', comment: '', decidedAt: null, history: [] };
    }
    if (!Array.isArray(reqItem.clientApproval.history)) {
      reqItem.clientApproval.history = [];
    }

    reqItem.clientApproval.status = status;
    reqItem.clientApproval.clientName = actorName;
    reqItem.clientApproval.comment = cleanComment;
    reqItem.clientApproval.decidedAt = now;
    reqItem.clientApproval.history.unshift({
      status,
      clientName: actorName,
      comment: cleanComment,
      decidedAt: now,
    });

    const actionType = status === 'Approved' ? 'requirement_approved' : 'changes_requested';
    pushAudit(
      project,
      actionType,
      actorName,
      `${status} requirement "${reqItem.title}"${cleanComment ? ` — "${cleanComment}"` : ''}`
    );
    pushNotification(
      project,
      actionType,
      `${actorName} marked "${reqItem.title}" as ${status}.`,
      actorName,
      reqItem.id
    );

    await project.save();

    return sendSuccess(res, {
      message: `Requirement marked as "${status}".`,
      data: { portal: serializeClientView(project) },
    });
  } catch (err) {
    return next(err);
  }
}
