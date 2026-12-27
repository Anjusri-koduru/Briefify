import { Project } from '../models/Project.js';
import { Revision } from '../models/Revision.js';
import { buildProjectSnapshot, computeChangeSummary } from '../utils/diffHelper.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export async function getRevisions(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id })
      .select('_id projectName currentVersion lastApprovedVersion')
      .lean();

    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const revisions = await Revision.find({ projectId: project._id, userId: req.user._id })
      .sort({ versionNumber: -1 })
      .lean();

    return sendSuccess(res, {
      message: 'Revision history retrieved successfully.',
      data: { revisions, currentVersion: project.currentVersion, lastApprovedVersion: project.lastApprovedVersion },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createRevision(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, userId: req.user._id });
    if (!project) {
      return sendError(res, {
        status: 404,
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const latestRevision = await Revision.findOne({ projectId: project._id, userId: req.user._id })
      .sort({ versionNumber: -1 })
      .lean();

    const previousData = latestRevision?.currentData || {};
    const currentData = buildProjectSnapshot(project);
    const changeSummary = computeChangeSummary(previousData, currentData);
    const nextVersion = (project.currentVersion || latestRevision?.versionNumber || 0) + 1;

    const revision = await Revision.create({
      projectId: project._id,
      userId: req.user._id,
      versionNumber: nextVersion,
      previousData,
      currentData,
      changeSummary,
      note: (req.body.note || 'Manual revision checkpoint created').trim(),
      isApprovedSnapshot: false,
      updatedBy: { userId: req.user._id, name: req.user.name || 'Workspace Owner', role: 'owner' },
      overallImpact: changeSummary.overallImpact || 'None',
    });

    project.currentVersion = nextVersion;
    await project.save();

    return sendSuccess(res, {
      status: 201,
      message: 'Revision checkpoint created.',
      data: { revision },
    });
  } catch (err) {
    return next(err);
  }
}
