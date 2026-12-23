import mongoose from 'mongoose';

const confirmedRequirementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    category: { type: String, default: 'Functional', trim: true },
    sourceQuote: { type: String, default: '', trim: true },
    sourceType: {
      type: String,
      enum: ['original_request', 'client_answer', 'user_added'],
      default: 'original_request',
    },
    evidenceVerified: { type: Boolean, default: false },
    status: { type: String, enum: ['Confirmed'], default: 'Confirmed' },
    edited: { type: Boolean, default: false },
    editHistory: [
      {
        previousTitle: String,
        previousDescription: String,
        note: String,
        editedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { _id: false }
);

const unclearRequirementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    originalPhrase: { type: String, default: '', trim: true },
    whyUnclear: { type: String, default: '', trim: true },
    informationNeeded: { type: String, default: '', trim: true },
    category: { type: String, default: 'Scope', trim: true },
    evidenceVerified: { type: Boolean, default: false },
    status: { type: String, enum: ['Unclear'], default: 'Unclear' },
    edited: { type: Boolean, default: false },
    editHistory: [
      {
        previousTitle: String,
        previousWhyUnclear: String,
        note: String,
        editedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { _id: false }
);

const missingRequirementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    field: { type: String, required: true, trim: true },
    whyItMatters: { type: String, default: '', trim: true },
    category: { type: String, default: 'Project Governance', trim: true },
    status: { type: String, enum: ['Missing'], default: 'Missing' },
    edited: { type: Boolean, default: false },
    editHistory: [
      {
        previousField: String,
        previousWhyItMatters: String,
        note: String,
        editedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { _id: false }
);

const vagueWordSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    phrase: { type: String, required: true, trim: true },
    contextSnippet: { type: String, default: '', trim: true },
    explanation: { type: String, default: '', trim: true },
    suggestedQuestion: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    questionText: { type: String, required: true, trim: true },
    relatedRequirement: { type: String, default: '', trim: true },
    relatedRequirementId: { type: String, default: '' },
    relatedStatus: {
      type: String,
      enum: ['Unclear', 'Missing', 'General', 'Confirmed'],
      default: 'Missing',
    },
    reasonForAsking: { type: String, default: '', trim: true },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    answerStatus: {
      type: String,
      enum: ['Pending', 'Answered', 'Resolved'],
      default: 'Pending',
    },
    isCustom: { type: Boolean, default: false },
  },
  { timestamps: true, _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    questionId: { type: String, required: true },
    questionText: { type: String, default: '' },
    answerText: { type: String, required: true },
    relatedRequirementId: { type: String, default: '' },
    relatedRequirementTitle: { type: String, default: '' },
    previousStatus: { type: String, default: '' },
    updatedStatus: { type: String, default: '' },
    resolved: { type: Boolean, default: false },
    answeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true, _id: false }
);

const deliverableSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    sourceEvidence: { type: String, default: '', trim: true },
    classification: {
      type: String,
      enum: ['Confirmed', 'To Be Confirmed', 'Suggested'],
      default: 'Confirmed',
    },
    completionStatus: {
      type: String,
      enum: ['Pending', 'Completed'],
      default: 'Pending',
    },
    isCustom: { type: Boolean, default: false },
  },
  { timestamps: true, _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: 150,
    },
    category: {
      type: String,
      required: [true, 'Project category is required'],
      trim: true,
      maxlength: 80,
    },
    originalRequest: {
      type: String,
      required: [true, 'Original client request is required'],
      maxlength: 15000,
    },
    clientName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    analysis: {
      mode: {
        type: String,
        enum: ['none', 'gemini', 'rule-based'],
        default: 'none',
      },
      model: { type: String, default: '' },
      notice: { type: String, default: '' },
      analyzedAt: { type: Date, default: null },
      confirmed: { type: [confirmedRequirementSchema], default: [] },
      unclear: { type: [unclearRequirementSchema], default: [] },
      missing: { type: [missingRequirementSchema], default: [] },
      vagueWords: { type: [vagueWordSchema], default: [] },
      extractedDeliverables: {
        confirmed: { type: [mongoose.Schema.Types.Mixed], default: [] },
        unclear: { type: [mongoose.Schema.Types.Mixed], default: [] },
        suggested: { type: [mongoose.Schema.Types.Mixed], default: [] },
      },
      responsibilities: {
        client: { type: [mongoose.Schema.Types.Mixed], default: [] },
        developer: { type: [mongoose.Schema.Types.Mixed], default: [] },
      },
      constraints: {
        deadlines: { type: [mongoose.Schema.Types.Mixed], default: [] },
        budget: { type: [mongoose.Schema.Types.Mixed], default: [] },
        platforms: { type: [mongoose.Schema.Types.Mixed], default: [] },
        technologies: { type: [mongoose.Schema.Types.Mixed], default: [] },
        languages: { type: [mongoose.Schema.Types.Mixed], default: [] },
        integrations: { type: [mongoose.Schema.Types.Mixed], default: [] },
        other: { type: [mongoose.Schema.Types.Mixed], default: [] },
      },
    },
    questions: { type: [questionSchema], default: [] },
    answers: { type: [answerSchema], default: [] },
    deliverables: { type: [deliverableSchema], default: [] },
    brief: {
      title: { type: String, default: '' },
      overview: { type: String, default: '' },
      objectives: { type: String, default: '' },
      functionalRequirements: { type: [String], default: [] },
      nonFunctionalRequirements: { type: [String], default: [] },
      clientResponsibilities: { type: [String], default: [] },
      developerResponsibilities: { type: [String], default: [] },
      timelineAndConstraints: { type: String, default: '' },
      pendingClarifications: { type: [String], default: [] },
      suggestions: { type: [String], default: [] },
      customNotes: { type: String, default: '' },
      approvalStatus: {
        type: String,
        enum: ['Pending Review', 'Approved'],
        default: 'Pending Review',
      },
      approvedAt: { type: Date, default: null },
      unresolvedAcknowledged: { type: Boolean, default: false },
      acknowledgedUnresolvedCount: { type: Number, default: 0 },
      lastEditedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: ['Draft', 'Analyzed', 'Awaiting Clarification', 'Ready for Review', 'Approved'],
      default: 'Draft',
      index: true,
    },
    currentVersion: { type: Number, default: 1 },
    lastApprovedVersion: { type: Number, default: 0 },
    pdfExportedAt: { type: Date, default: null },
    pdfExportCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ userId: 1, status: 1 });
projectSchema.index({ userId: 1, projectName: 'text', clientName: 'text', category: 'text' });

export const Project = mongoose.model('Project', projectSchema);
