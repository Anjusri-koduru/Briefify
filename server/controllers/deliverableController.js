import crypto from 'crypto';
import { Project } from '../models/Project.js';
import { buildProjectSnapshot } from '../utils/diffHelper.js';
import { recordRevisionSnapshot } from './projectController.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export async function updateDeliverables(req, res, next) {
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
    const incoming = req.body.deliverables || [];

    const sanitized = incoming
      .filter((d) => d && typeof d.title === 'string' && d.title.trim())
      .map((d) => ({
        id: d.id || makeId('dlv'),
        title: d.title.trim(),
        description: typeof d.description === 'string' ? d.description.trim() : '',
        sourceEvidence: typeof d.sourceEvidence === 'string' ? d.sourceEvidence.trim() : '',
        classification: ['Confirmed', 'To Be Confirmed', 'Suggested'].includes(d.classification)
          ? d.classification
          : 'To Be Confirmed',
        completionStatus: d.completionStatus === 'Completed' ? 'Completed' : 'Pending',
        isCustom: Boolean(d.isCustom),
      }));

    project.deliverables = sanitized;
    await recordRevisionSnapshot(project, req.user._id, previousSnapshot, 'Deliverables checklist updated');
    await project.save();

    return sendSuccess(res, {
      message: 'Deliverables checklist saved successfully.',
      data: { deliverables: project.deliverables, project },
    });
  } catch (err) {
    return next(err);
  }
}
