import { Project } from '../models/Project.js';
import { Revision } from '../models/Revision.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { buildProjectSnapshot, computeChangeSummary } from '../utils/diffHelper.js';

export async function recordRevisionSnapshot(
  project,
  userId,
  previousData,
  note = '',
  isApprovedSnapshot = false,
  actor = null
) {
  const nextVersion = (project.currentVersion || 0) + 1;
  const currentData = buildProjectSnapshot(project);
  const changeSummary = computeChangeSummary(previousData, currentData);

  await Revision.create({
    projectId: project._id,
    userId,
    versionNumber: nextVersion,
    previousData,
    currentData,
    changeSummary,
    note,
    isApprovedSnapshot,
    updatedBy: actor || { userId, name: 'Workspace Owner', role: 'owner' },
    overallImpact: changeSummary.overallImpact || 'None',
  });

  project.currentVersion = nextVersion;
  if (isApprovedSnapshot) {
    project.lastApprovedVersion = nextVersion;
  }
}

export async function createProject(req, res, next) {
  try {
    const { projectName, category, originalRequest, clientName = '', description = '' } = req.body;

    const project = await Project.create({
      userId: req.user._id,
      projectName: projectName.trim(),
      category: category.trim(),
      originalRequest, // preserve exact client text without trimming interior formatting or rewriting
      clientName: clientName.trim(),
      description: description.trim(),
      status: 'Draft',
      brief: {
        title: `${projectName.trim()} — Project Requirements Document`,
        overview: description.trim() || '',
        approvalStatus: 'Pending Review',
      },
      currentVersion: 1,
    });

    await Revision.create({
      projectId: project._id,
      userId: req.user._id,
      versionNumber: 1,
      previousData: {},
      currentData: buildProjectSnapshot(project),
      changeSummary: {
        headline: 'Initial draft created from original client request',
        added: [{ section: 'Project', label: project.projectName, detail: 'Draft created' }],
        removed: [],
        modified: [],
      },
      note: 'Initial draft creation',
      isApprovedSnapshot: false,
      updatedBy: { userId: req.user._id, name: req.user.name || 'Workspace Owner', role: 'owner' },
      overallImpact: 'Low',
    });

    return sendSuccess(res, {
      status: 201,
      message: 'Project created successfully.',
      data: { project },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProjects(req, res, next) {
  try {
    const { search = '', status = '', sort = 'newest' } = req.query;
    const filter = { userId: req.user._id };

    if (status && ['Draft', 'Analyzed', 'Awaiting Clarification', 'Ready for Review', 'Approved'].includes(status)) {
      filter.status = status;
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ projectName: regex }, { clientName: regex }, { category: regex }];
    }

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const projects = await Project.find(filter).sort(sortOption).lean();

    return sendSuccess(res, {
      message: 'Projects retrieved successfully.',
      data: { projects, count: projects.length },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const projects = await Project.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();

    const totalProjects = projects.length;
    const completedBriefs = projects.filter((p) => p.status === 'Approved').length;
    const draftProjects = projects.filter((p) => p.status === 'Draft').length;
    const pendingClarifications = projects.reduce(
      (sum, p) => sum + (p.questions || []).filter((q) => q.answerStatus === 'Pending').length,
      0
    );

    const recentProjects = projects.slice(0, 6).map((p) => {
      const totalQ = (p.questions || []).length;
      const answeredQ = (p.questions || []).filter((q) => q.answerStatus !== 'Pending').length;
      const totalDel = (p.deliverables || []).filter((d) => d.classification === 'Confirmed').length;
      const doneDel = (p.deliverables || []).filter(
        (d) => d.classification === 'Confirmed' && d.completionStatus === 'Completed'
      ).length;

      let progress = 15;
      if (p.analysis?.mode && p.analysis.mode !== 'none') progress = 45;
      if (totalQ > 0) progress += Math.round((answeredQ / totalQ) * 30);
      if (p.status === 'Ready for Review') progress = Math.max(progress, 85);
      if (p.status === 'Approved') progress = 100;

      return {
        _id: p._id,
        projectName: p.projectName,
        category: p.category,
        clientName: p.clientName,
        status: p.status,
        confirmedCount: (p.analysis?.confirmed || []).length,
        unclearCount: (p.analysis?.unclear || []).length,
        missingCount: (p.analysis?.missing || []).length,
        pendingQuestions: totalQ - answeredQ,
        deliverablesCompleted: doneDel,
        deliverablesTotal: totalDel,
        progress: Math.min(100, progress),
        updatedAt: p.updatedAt,
        createdAt: p.createdAt,
        pdfExportCount: p.pdfExportCount || 0,
      };
    });

    const recentRevisions = await Revision.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('projectId', 'projectName')
      .lean();

    const recentActivity = recentRevisions.map((r) => ({
      id: r._id,
      projectId: r.projectId?._id || r.projectId,
      projectName: r.projectId?.projectName || 'Project',
      versionNumber: r.versionNumber,
      summary: r.changeSummary?.headline || r.note || 'Updated project',
      note: r.note || '',
      isApprovedSnapshot: Boolean(r.isApprovedSnapshot),
      createdAt: r.createdAt,
    }));

    return sendSuccess(res, {
      message: 'Dashboard statistics retrieved.',
      data: {
        summary: {
          totalProjects,
          completedBriefs,
          pendingClarifications,
          draftProjects,
        },
        statusBreakdown: {
          Draft: projects.filter((p) => p.status === 'Draft').length,
          Analyzed: projects.filter((p) => p.status === 'Analyzed').length,
          'Awaiting Clarification': projects.filter((p) => p.status === 'Awaiting Clarification').length,
          'Ready for Review': projects.filter((p) => p.status === 'Ready for Review').length,
          Approved: projects.filter((p) => p.status === 'Approved').length,
        },
        recentProjects,
        recentActivity,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getProjectById(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return sendSuccess(res, {
      message: 'Project retrieved successfully.',
      data: { project },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const previousSnapshot = buildProjectSnapshot(project);
    const { projectName, category, clientName, description, status, analysis, editNote } = req.body;

    if (projectName !== undefined) project.projectName = projectName.trim();
    if (category !== undefined) project.category = category.trim();
    if (clientName !== undefined) project.clientName = clientName.trim();
    if (description !== undefined) project.description = description.trim();
    if (status !== undefined) project.status = status;

    // Never allow silent overwrite of originalRequest!
    // Allow updating extracted requirement items while preserving source quotes & editHistory
    if (analysis && typeof analysis === 'object') {
      if (Array.isArray(analysis.confirmed)) {
        project.analysis.confirmed = analysis.confirmed;
      }
      if (Array.isArray(analysis.unclear)) {
        project.analysis.unclear = analysis.unclear;
      }
      if (Array.isArray(analysis.missing)) {
        project.analysis.missing = analysis.missing;
      }
    }

    await recordRevisionSnapshot(
      project,
      req.user._id,
      previousSnapshot,
      editNote || 'Project details updated',
      false,
      { userId: req.user._id, name: req.user.name || 'Workspace Owner', role: 'owner' }
    );
    await project.save();

    return sendSuccess(res, {
      message: 'Project updated successfully.',
      data: { project },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    await Revision.deleteMany({ projectId: project._id, userId: req.user._id });

    return sendSuccess(res, {
      message: 'Project and revision history deleted successfully.',
      data: { deletedId: project._id },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markPdfExported(req, res, next) {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.projectId, userId: req.user._id },
      {
        $set: { pdfExportedAt: new Date() },
        $inc: { pdfExportCount: 1 },
      },
      { new: true }
    );

    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return sendSuccess(res, {
      message: 'PDF export recorded.',
      data: {
        pdfExportedAt: project.pdfExportedAt,
        pdfExportCount: project.pdfExportCount,
      },
    });
  } catch (err) {
    return next(err);
  }
}
