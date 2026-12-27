import { Project } from '../models/Project.js';
import { Revision } from '../models/Revision.js';
import { computeChangeSummary } from '../utils/diffHelper.js';
import { analyzeScopeChange } from '../services/scopeChangeService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export async function getScopeChangeHistory(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id })
      .select('_id projectName currentVersion scopeChangeReports')
      .lean();
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const revisions = await Revision.find({ projectId: project._id, userId: req.user._id })
      .sort({ versionNumber: -1 })
      .lean();

    const history = revisions.map((r) => {
      const addedCount = (r.changeSummary?.added || []).length;
      const removedCount = (r.changeSummary?.removed || []).length;
      const modifiedCount = (r.changeSummary?.modified || []).length;
      const total = addedCount + removedCount + modifiedCount;

      let impactLevel = r.overallImpact || r.changeSummary?.overallImpact;
      if (!impactLevel || impactLevel === 'None') {
        impactLevel = total >= 6 || removedCount >= 2 ? 'High' : total >= 3 ? 'Medium' : total >= 1 ? 'Low' : 'None';
      }

      return {
        _id: r._id,
        versionNumber: r.versionNumber,
        createdAt: r.createdAt,
        updatedBy: r.updatedBy?.name || 'Workspace Owner',
        updatedByRole: r.updatedBy?.role || 'owner',
        note: r.note || '',
        addedCount,
        modifiedCount,
        removedCount,
        unchangedCount: (r.changeSummary?.unchanged || []).length,
        impactLevel,
        isApprovedSnapshot: Boolean(r.isApprovedSnapshot),
        headline: r.changeSummary?.headline || '',
      };
    });

    return sendSuccess(res, {
      message: 'Scope change history retrieved.',
      data: {
        history,
        reports: project.scopeChangeReports || [],
        currentVersion: project.currentVersion || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function compareRevisions(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id })
      .select('_id projectName')
      .lean();
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const fromVersion = Number(req.query.from);
    const toVersion = Number(req.query.to);

    if (!Number.isFinite(fromVersion) || !Number.isFinite(toVersion)) {
      return sendError(res, {
        status: 400,
        code: 'INVALID_VERSIONS',
        message: 'Provide valid numeric "from" and "to" revision version numbers.',
      });
    }

    const [fromRev, toRev] = await Promise.all([
      Revision.findOne({ projectId: project._id, userId: req.user._id, versionNumber: fromVersion }).lean(),
      Revision.findOne({ projectId: project._id, userId: req.user._id, versionNumber: toVersion }).lean(),
    ]);

    if (!fromRev || !toRev) {
      return sendError(res, {
        status: 404,
        code: 'REVISION_NOT_FOUND',
        message: 'One or both selected revisions were not found.',
      });
    }

    const diff = computeChangeSummary(fromRev.currentData || {}, toRev.currentData || {});

    return sendSuccess(res, {
      message: `Compared revision v${fromVersion} vs v${toVersion}.`,
      data: {
        fromVersion,
        toVersion,
        fromDate: fromRev.createdAt,
        toDate: toRev.createdAt,
        fromAuthor: fromRev.updatedBy?.name || 'Workspace Owner',
        toAuthor: toRev.updatedBy?.name || 'Workspace Owner',
        diff,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createScopeChangeReport(req, res, next) {
  try {
    const { fromVersion, toVersion } = req.body;
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const fromNum = Number(fromVersion);
    const toNum = Number(toVersion);
    if (!Number.isFinite(fromNum) || !Number.isFinite(toNum)) {
      return sendError(res, {
        status: 400,
        code: 'INVALID_VERSIONS',
        message: 'Valid "fromVersion" and "toVersion" numbers are required.',
      });
    }

    const [fromRev, toRev] = await Promise.all([
      Revision.findOne({ projectId: project._id, userId: req.user._id, versionNumber: fromNum }).lean(),
      Revision.findOne({ projectId: project._id, userId: req.user._id, versionNumber: toNum }).lean(),
    ]);

    if (!fromRev || !toRev) {
      return sendError(res, {
        status: 404,
        code: 'REVISION_NOT_FOUND',
        message: 'One or both selected revisions could not be found.',
      });
    }

    const report = await analyzeScopeChange({ project, fromRevision: fromRev, toRevision: toRev });
    report.createdBy = req.user.name || 'Workspace Owner';

    if (!Array.isArray(project.scopeChangeReports)) project.scopeChangeReports = [];
    project.scopeChangeReports.unshift(report);
    if (project.scopeChangeReports.length > 30) {
      project.scopeChangeReports = project.scopeChangeReports.slice(0, 30);
    }

    await project.save();

    return sendSuccess(res, {
      status: 201,
      message:
        report.analysisMode === 'gemini'
          ? 'Scope Change Report generated with Google Gemini AI.'
          : 'Scope Change Report generated using conservative rule-based estimates.',
      data: {
        report,
        reports: project.scopeChangeReports,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateScopeChangeReport(req, res, next) {
  try {
    const { projectId, reportId } = req.params;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const report = (project.scopeChangeReports || []).find((r) => r.id === reportId);
    if (!report) {
      return sendError(res, { status: 404, code: 'REPORT_NOT_FOUND', message: 'Scope Change Report not found.' });
    }

    const { title, customNotes, risks, recommendations, sharedWithClient } = req.body;
    if (title !== undefined && String(title).trim()) report.title = String(title).trim().slice(0, 200);
    if (customNotes !== undefined) report.customNotes = String(customNotes).slice(0, 3000);
    if (Array.isArray(risks)) report.risks = risks.map((r) => String(r).trim()).filter(Boolean);
    if (Array.isArray(recommendations)) {
      report.recommendations = recommendations.map((r) => String(r).trim()).filter(Boolean);
    }
    if (sharedWithClient !== undefined) report.sharedWithClient = Boolean(sharedWithClient);
    report.updatedAt = new Date();

    await project.save();

    return sendSuccess(res, {
      message: 'Scope Change Report updated.',
      data: { report, reports: project.scopeChangeReports },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteScopeChangeReport(req, res, next) {
  try {
    const { projectId, reportId } = req.params;
    const project = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, { status: 404, code: 'PROJECT_NOT_FOUND', message: 'Project not found.' });
    }

    const initial = (project.scopeChangeReports || []).length;
    project.scopeChangeReports = (project.scopeChangeReports || []).filter((r) => r.id !== reportId);
    if (project.scopeChangeReports.length === initial) {
      return sendError(res, { status: 404, code: 'REPORT_NOT_FOUND', message: 'Scope Change Report not found.' });
    }

    await project.save();

    return sendSuccess(res, {
      message: 'Scope Change Report deleted.',
      data: { reports: project.scopeChangeReports },
    });
  } catch (err) {
    return next(err);
  }
}
