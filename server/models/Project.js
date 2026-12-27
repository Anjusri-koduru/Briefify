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
    clientApproval: {
      status: {
        type: String,
        enum: ['Pending Approval', 'Approved', 'Changes Requested'],
        default: 'Pending Approval',
      },
      clientName: { type: String, default: '', trim: true },
      comment: { type: String, default: '', trim: true },
      decidedAt: { type: Date, default: null },
      history: [
        {
          status: {
            type: String,
            enum: ['Pending Approval', 'Approved', 'Changes Requested'],
          },
          clientName: { type: String, default: '' },
          comment: { type: String, default: '' },
          decidedAt: { type: Date, default: Date.now },
        },
      ],
    },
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
      enum: ['Pending', 'Answered', 'Reviewed', 'Resolved'],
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
    comment: { type: String, default: '', trim: true },
    source: {
      type: String,
      enum: ['owner', 'client'],
      default: 'owner',
    },
    submittedBy: { type: String, default: '', trim: true },
    reviewStatus: {
      type: String,
      enum: ['Pending', 'Reviewed'],
      default: 'Pending',
    },
    reviewedAt: { type: Date, default: null },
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
    // Round 3 — Feature 1: Client Collaboration Portal
    shareAccess: {
      enabled: { type: Boolean, default: false },
      tokenHash: { type: String, default: '', select: false },
      tokenPreview: { type: String, default: '' },
      clientLabel: { type: String, default: '', trim: true, maxlength: 120 },
      expiresAt: { type: Date, default: null },
      revokedAt: { type: Date, default: null },
      createdAt: { type: Date, default: null },
      sharedReportIds: { type: [String], default: [] },
      auditLog: {
        type: [
          {
            id: String,
            action: String,
            actor: String,
            detail: String,
            createdAt: { type: Date, default: Date.now },
          },
        ],
        default: [],
      },
    },
    ownerNotifications: {
      type: [
        {
          id: { type: String, required: true },
          type: {
            type: String,
            enum: ['client_answer', 'requirement_approved', 'changes_requested', 'share_created', 'share_revoked'],
            default: 'client_answer',
          },
          message: { type: String, required: true },
          actor: { type: String, default: '' },
          relatedId: { type: String, default: '' },
          read: { type: Boolean, default: false },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    // Round 3 — Feature 2: Advanced AI Requirement Validation
    validation: {
      mode: { type: String, enum: ['none', 'gemini', 'rule-based'], default: 'none' },
      model: { type: String, default: '' },
      notice: { type: String, default: '' },
      validatedAt: { type: Date, default: null },
      completenessScore: { type: Number, default: 0, min: 0, max: 100 },
      categoryScores: { type: [mongoose.Schema.Types.Mixed], default: [] },
      conflicts: {
        type: [
          {
            id: { type: String, required: true },
            title: { type: String, required: true },
            relatedRequirements: { type: [String], default: [] },
            sourceQuotes: { type: [String], default: [] },
            explanation: { type: String, default: '' },
            severity: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
            suggestedQuestion: { type: String, default: '' },
            resolutionStatus: { type: String, enum: ['Unresolved', 'Resolved'], default: 'Unresolved' },
            resolutionNote: { type: String, default: '' },
            resolvedAt: { type: Date, default: null },
            isSuggestion: { type: Boolean, default: true },
          },
        ],
        default: [],
      },
      dependencies: {
        type: [
          {
            id: { type: String, required: true },
            requirement: { type: String, required: true },
            dependsOn: { type: String, required: true },
            explanation: { type: String, default: '' },
            status: {
              type: String,
              enum: ['Unresolved', 'Confirmed', 'Resolved', 'Dismissed'],
              default: 'Unresolved',
            },
            isSuggestion: { type: Boolean, default: true },
          },
        ],
        default: [],
      },
      missingInfo: { type: [String], default: [] },
      recommendations: { type: [String], default: [] },
    },
    validationHistory: {
      type: [
        {
          id: { type: String, required: true },
          mode: { type: String, enum: ['gemini', 'rule-based'], default: 'rule-based' },
          model: { type: String, default: '' },
          completenessScore: { type: Number, default: 0 },
          conflictsCount: { type: Number, default: 0 },
          unresolvedConflictsCount: { type: Number, default: 0 },
          dependenciesCount: { type: Number, default: 0 },
          notice: { type: String, default: '' },
          validatedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    // Round 3 — Feature 3: Intelligent Scope Change Reports
    scopeChangeReports: {
      type: [
        {
          id: { type: String, required: true },
          title: { type: String, required: true },
          fromVersion: { type: Number, required: true },
          toVersion: { type: Number, required: true },
          changeSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
          diffDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
          impacts: { type: [mongoose.Schema.Types.Mixed], default: [] },
          overallImpact: {
            type: String,
            enum: ['Low', 'Medium', 'High', 'Insufficient Information'],
            default: 'Insufficient Information',
          },
          risks: { type: [String], default: [] },
          recommendations: { type: [String], default: [] },
          itemsRequiringApproval: { type: [String], default: [] },
          analysisMode: { type: String, enum: ['gemini', 'rule-based'], default: 'rule-based' },
          analysisModel: { type: String, default: '' },
          analysisNotice: { type: String, default: '' },
          customNotes: { type: String, default: '' },
          sharedWithClient: { type: Boolean, default: false },
          createdBy: { type: String, default: '' },
          createdAt: { type: Date, default: Date.now },
          updatedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        if (ret.shareAccess) {
          delete ret.shareAccess.tokenHash;
        }
        return ret;
      },
    },
  }
);

projectSchema.index({ 'shareAccess.tokenHash': 1 });

projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ userId: 1, status: 1 });
projectSchema.index({ userId: 1, projectName: 'text', clientName: 'text', category: 'text' });

export const Project = mongoose.model('Project', projectSchema);
