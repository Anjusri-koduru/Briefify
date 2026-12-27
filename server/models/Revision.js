import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
    },
    previousData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    currentData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    changeSummary: {
      headline: { type: String, default: '' },
      added: { type: [mongoose.Schema.Types.Mixed], default: [] },
      removed: { type: [mongoose.Schema.Types.Mixed], default: [] },
      modified: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    isApprovedSnapshot: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, default: 'Workspace Owner' },
      role: { type: String, enum: ['owner', 'client'], default: 'owner' },
    },
    overallImpact: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'None'],
      default: 'None',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

revisionSchema.index({ projectId: 1, versionNumber: -1 });

export const Revision = mongoose.model('Revision', revisionSchema);
