import crypto from 'crypto';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export function buildDeliverablesFromAnalysis(analysis = {}) {
  const result = [];
  const extracted = analysis.extractedDeliverables || {};

  for (const item of extracted.confirmed || []) {
    result.push({
      id: makeId('dlv'),
      title: item.title || 'Confirmed Deliverable',
      description: item.description || '',
      sourceEvidence: item.sourceEvidence || '',
      classification: 'Confirmed',
      completionStatus: 'Pending',
      isCustom: false,
    });
  }

  for (const item of extracted.unclear || []) {
    result.push({
      id: makeId('dlv'),
      title: item.title || 'Clarification Item',
      description: item.description || '',
      sourceEvidence: item.sourceEvidence || '',
      classification: 'To Be Confirmed',
      completionStatus: 'Pending',
      isCustom: false,
    });
  }

  for (const item of extracted.suggested || []) {
    result.push({
      id: makeId('dlv'),
      title: item.title || 'Suggested Enhancement',
      description: item.description || 'Suggested — not confirmed by client.',
      sourceEvidence: '',
      classification: 'Suggested',
      completionStatus: 'Pending',
      isCustom: false,
    });
  }

  return result;
}

export function buildBriefFromProject(project) {
  const analysis = project.analysis || {};
  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const questions = project.questions || [];
  const constraints = analysis.constraints || {};

  const functionalRequirements = confirmed
    .filter((r) => !['Non-Functional', 'Constraints'].includes(r.category))
    .map((r) => `${r.title}: ${r.description || r.sourceQuote}`);

  const nonFunctionalRequirements = confirmed
    .filter((r) => r.category === 'Non-Functional')
    .map((r) => `${r.title}: ${r.description || r.sourceQuote}`);

  if (nonFunctionalRequirements.length === 0) {
    nonFunctionalRequirements.push('To Be Confirmed — no explicit non-functional requirements (performance, security, accessibility) were confirmed.');
  }

  const clientResponsibilities = (analysis.responsibilities?.client || []).map((r) => r.item);
  const developerResponsibilities = (analysis.responsibilities?.developer || []).map((r) => r.item);

  const constraintLines = [];
  for (const [label, list] of [
    ['Deadlines', constraints.deadlines],
    ['Budget', constraints.budget],
    ['Platforms', constraints.platforms],
    ['Technologies', constraints.technologies],
    ['Languages', constraints.languages],
    ['Integrations', constraints.integrations],
    ['Other', constraints.other],
  ]) {
    if (Array.isArray(list) && list.length > 0) {
      constraintLines.push(`${label}: ${list.map((c) => c.value).join('; ')}`);
    }
  }

  const timelineAndConstraints =
    constraintLines.length > 0
      ? constraintLines.join('\n')
      : 'To Be Confirmed — no explicit budget, deadline, or technical constraints were specified in the original client request.';

  const pendingClarifications = [
    ...unclear.map((u) => `[Unclear] ${u.title} — ${u.informationNeeded}`),
    ...missing.map((m) => `[Missing] ${m.field} — ${m.whyItMatters}`),
    ...questions
      .filter((q) => q.answerStatus === 'Pending')
      .slice(0, 10)
      .map((q) => `[Question - ${q.priority}] ${q.questionText}`),
  ];

  // Deduplicate simple strings
  const uniquePending = Array.from(new Set(pendingClarifications));

  const suggestions = (analysis.extractedDeliverables?.suggested || []).map(
    (s) => `${s.title} (Suggestion — not confirmed): ${s.description || ''}`.trim()
  );

  const overview = [
    `${project.projectName} is categorized under "${project.category}".`,
    project.clientName ? `Client: ${project.clientName}.` : 'Client Name: To Be Confirmed.',
    project.description ? project.description : '',
    `Currently documented from the original client request: ${confirmed.length} confirmed item(s), ${unclear.length} unclear item(s), and ${missing.length} missing decision(s).`,
  ]
    .filter(Boolean)
    .join(' ');

  const objectives =
    confirmed.length > 0
      ? `Deliver the explicitly confirmed scope (${confirmed.map((c) => c.title).join(', ')}) while resolving all ${unclear.length + missing.length} pending clarification(s) prior to full development.`
      : 'Clarify core requirements with the client before committing to implementation scope and timeline.';

  return {
    title: `${project.projectName} — Project Requirements Document`,
    overview,
    objectives,
    functionalRequirements:
      functionalRequirements.length > 0
        ? functionalRequirements
        : ['To Be Confirmed — awaiting explicit functional scope confirmation.'],
    nonFunctionalRequirements,
    clientResponsibilities:
      clientResponsibilities.length > 0
        ? clientResponsibilities
        : ['To Be Confirmed'],
    developerResponsibilities:
      developerResponsibilities.length > 0
        ? developerResponsibilities
        : ['To Be Confirmed'],
    timelineAndConstraints,
    pendingClarifications: uniquePending,
    suggestions,
    customNotes: project.brief?.customNotes || '',
    approvalStatus: 'Pending Review',
    approvedAt: null,
    unresolvedAcknowledged: false,
    acknowledgedUnresolvedCount: 0,
    lastEditedAt: new Date(),
  };
}
