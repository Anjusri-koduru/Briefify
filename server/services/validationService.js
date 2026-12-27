import crypto from 'crypto';
import { env } from '../config/env.js';
import { quoteExistsInSource } from './ruleBasedAnalyzer.js';
import { generateGeminiJson } from './geminiClient.js';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function extractJsonBlock(text = '') {
  const cleaned = String(text)
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('AI validation response did not contain valid JSON.');
  }
}

function safeStr(v, fb = '') {
  return typeof v === 'string' ? v.trim() : fb;
}

function safeArr(v) {
  return Array.isArray(v) ? v : [];
}

/**
 * Transparent deterministic Project Completeness Score (0 - 100).
 * 10 categories × 10 points each = 100.
 * Never treats unspecified budget/timeline as confirmed.
 */
export function computeCompletenessScore(project, { conflicts = [], dependencies = [] } = {}) {
  const analysis = project.analysis || {};
  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const deliverables = (project.deliverables || []).filter((d) => d.classification === 'Confirmed');
  const constraints = analysis.constraints || {};
  const brief = project.brief || {};
  const allConfirmedText = [
    project.originalRequest || '',
    ...confirmed.map((c) => `${c.title} ${c.description} ${c.sourceQuote}`),
    ...(project.answers || []).map((a) => a.answerText),
  ].join(' ');

  const hasMissing = (regex) => missing.some((m) => regex.test(m.field || ''));

  const categories = [];

  // 1. Project objectives (10)
  const objectivesOk = brief.objectives && !/clarify core requirements/i.test(brief.objectives) && brief.objectives.trim().length > 25;
  categories.push({
    key: 'objectives',
    label: 'Project Objectives',
    score: objectivesOk ? 10 : confirmed.length > 0 ? 5 : 0,
    maxScore: 10,
    status: objectivesOk ? 'Complete' : confirmed.length > 0 ? 'Partial' : 'Missing',
    reason: objectivesOk
      ? 'Project objectives are clearly defined based on confirmed requirements.'
      : confirmed.length > 0
        ? '−5 pts: Objectives rely on partial scope; unresolved clarifications remain.'
        : '−10 pts: No clear confirmed objectives defined yet.',
  });

  // 2. Functional requirements (10)
  const funcCount = confirmed.filter((c) => !['Non-Functional', 'Constraints'].includes(c.category)).length;
  const funcScore = funcCount >= 4 && unclear.length === 0 ? 10 : funcCount >= 2 ? 7 : funcCount >= 1 ? 4 : 0;
  categories.push({
    key: 'functional',
    label: 'Functional Requirements',
    score: funcScore,
    maxScore: 10,
    status: funcScore >= 9 ? 'Complete' : funcScore >= 4 ? 'Partial' : 'Missing',
    reason:
      funcScore === 10
        ? `${funcCount} confirmed functional requirements with no unclear items.`
        : `−${10 - funcScore} pts: ${funcCount} confirmed requirement(s), ${unclear.length} unclear item(s) still need clarity.`,
  });

  // 3. User roles (10)
  const rolesMentioned = /\b(admin|administrator|staff|manager|customer|user role|moderator|vendor|seller|doctor|patient|teacher|student|permissions?)\b/i.test(allConfirmedText);
  const rolesMissing = hasMissing(/user roles|roles and permissions/i);
  const rolesScore = rolesMentioned && !rolesMissing ? 10 : rolesMentioned ? 5 : 0;
  categories.push({
    key: 'roles',
    label: 'User Roles & Permissions',
    score: rolesScore,
    maxScore: 10,
    status: rolesScore === 10 ? 'Complete' : rolesScore > 0 ? 'Partial' : 'Missing',
    reason:
      rolesScore === 10
        ? 'User roles are explicitly referenced.'
        : rolesScore > 0
          ? '−5 pts: Roles mentioned briefly, but permissions still flagged as missing.'
          : '−10 pts: User roles and permissions are not specified.',
  });

  // 4. Deliverables (10)
  const delScore = deliverables.length >= 3 ? 10 : deliverables.length >= 1 ? 6 : 0;
  categories.push({
    key: 'deliverables',
    label: 'Deliverables',
    score: delScore,
    maxScore: 10,
    status: delScore === 10 ? 'Complete' : delScore > 0 ? 'Partial' : 'Missing',
    reason:
      delScore === 10
        ? `${deliverables.length} confirmed deliverables documented with evidence.`
        : delScore > 0
          ? `−${10 - delScore} pts: Only ${deliverables.length} confirmed deliverable(s); additional scope remains To Be Confirmed.`
          : '−10 pts: No confirmed deliverables defined yet.',
  });

  // 5. Technical requirements (10)
  const hasTech =
    (constraints.technologies || []).length > 0 ||
    (constraints.platforms || []).length > 0 ||
    (constraints.integrations || []).length > 0;
  const techMissing = hasMissing(/integration|hosting|delivery/i);
  const techScore = hasTech && !techMissing ? 10 : hasTech ? 6 : 0;
  categories.push({
    key: 'technical',
    label: 'Technical Requirements',
    score: techScore,
    maxScore: 10,
    status: techScore === 10 ? 'Complete' : techScore > 0 ? 'Partial' : 'Missing',
    reason:
      techScore === 10
        ? 'Platforms, technologies, or integrations are specified.'
        : techScore > 0
          ? `−${10 - techScore} pts: Some platform/tech details present, but integrations or hosting are missing.`
          : '−10 pts: No explicit platform, stack, or integration requirements stated.',
  });

  // 6. Timeline & deadlines (10)
  const hasDeadline = (constraints.deadlines || []).length > 0;
  const timelineMissing = hasMissing(/timeline|deadline/i);
  const timelineScore = hasDeadline && !timelineMissing ? 10 : hasDeadline ? 6 : 0;
  categories.push({
    key: 'timeline',
    label: 'Timeline & Deadlines',
    score: timelineScore,
    maxScore: 10,
    status: timelineScore === 10 ? 'Complete' : timelineScore > 0 ? 'Partial' : 'Missing',
    reason:
      timelineScore === 10
        ? 'Concrete deadline/timeline constraint is explicitly documented.'
        : timelineScore > 0
          ? '−4 pts: Timeline mentioned partially; exact target date still needed.'
          : '−10 pts: Timeline and deadlines are NOT specified (not assumed as confirmed).',
  });

  // 7. Budget (10)
  const hasBudget = (constraints.budget || []).length > 0;
  const budgetScore = hasBudget ? 10 : 0;
  categories.push({
    key: 'budget',
    label: 'Budget Constraints',
    score: budgetScore,
    maxScore: 10,
    status: budgetScore === 10 ? 'Complete' : 'Missing',
    reason: hasBudget
      ? 'Budget range is explicitly stated by the client.'
      : '−10 pts: Budget is NOT specified in the request (never assumed).',
  });

  // 8. Constraints (10)
  const constraintGroupsCount = [
    constraints.deadlines,
    constraints.budget,
    constraints.platforms,
    constraints.technologies,
    constraints.languages,
    constraints.integrations,
    constraints.other,
  ].filter((list) => Array.isArray(list) && list.length > 0).length;
  const constraintScore = constraintGroupsCount >= 3 ? 10 : constraintGroupsCount >= 1 ? 5 : 0;
  categories.push({
    key: 'constraints',
    label: 'Constraints & Boundaries',
    score: constraintScore,
    maxScore: 10,
    status: constraintScore === 10 ? 'Complete' : constraintScore > 0 ? 'Partial' : 'Missing',
    reason:
      constraintScore === 10
        ? `${constraintGroupsCount} constraint categories explicitly captured.`
        : constraintScore > 0
          ? `−5 pts: Only ${constraintGroupsCount} constraint category/categories specified.`
          : '−10 pts: No explicit constraints or limitations recorded.',
  });

  // 9. Dependencies (10)
  const unresolvedDeps = dependencies.filter((d) => d.status === 'Unresolved').length;
  const unresolvedConflicts = conflicts.filter((c) => c.resolutionStatus === 'Unresolved').length;
  let depScore = dependencies.length === 0 ? 5 : unresolvedDeps === 0 ? 10 : Math.max(2, 10 - unresolvedDeps * 2);
  if (unresolvedConflicts > 0) {
    depScore = Math.max(0, depScore - Math.min(4, unresolvedConflicts * 2));
  }
  categories.push({
    key: 'dependencies',
    label: 'Dependencies & Conflict Clarity',
    score: depScore,
    maxScore: 10,
    status: depScore >= 9 ? 'Complete' : depScore >= 4 ? 'Partial' : 'Missing',
    reason:
      unresolvedConflicts > 0 || unresolvedDeps > 0
        ? `−${10 - depScore} pts: ${unresolvedConflicts} unresolved conflict(s) and ${unresolvedDeps} unconfirmed dependency link(s).`
        : dependencies.length > 0
          ? 'All identified dependencies are confirmed or resolved with no open conflicts.'
          : '−5 pts: No dependencies explicitly documented yet.',
  });

  // 10. Acceptance criteria (10)
  const hasAcceptance = /\b(acceptance criteria|test|testing|qa|uat|wcag|sign[- ]off|performance target|response time|<\s*\d+\s*s)\b/i.test(allConfirmedText);
  const accScore = hasAcceptance && !hasMissing(/testing|acceptance/i) ? 10 : hasAcceptance ? 6 : 0;
  categories.push({
    key: 'acceptance',
    label: 'Acceptance Criteria & QA',
    score: accScore,
    maxScore: 10,
    status: accScore === 10 ? 'Complete' : accScore > 0 ? 'Partial' : 'Missing',
    reason:
      accScore === 10
        ? 'Testing or acceptance criteria explicitly specified.'
        : accScore > 0
          ? '−4 pts: Testing mentioned partially; formal sign-off criteria still needed.'
          : '−10 pts: Testing and acceptance criteria are not specified.',
  });

  const overall = Math.min(
    100,
    Math.max(
      0,
      categories.reduce((sum, c) => sum + c.score, 0)
    )
  );

  return {
    overall,
    categories,
  };
}

function buildCombinedEvidenceText(project) {
  const confirmed = (project.analysis?.confirmed || []).map(
    (c) => `- [Confirmed] ${c.title}: ${c.description || ''} | Quote: "${c.sourceQuote || ''}"`
  );
  const unclear = (project.analysis?.unclear || []).map(
    (u) => `- [Unclear] ${u.title}: "${u.originalPhrase || ''}" (${u.whyUnclear || ''})`
  );
  const answers = (project.answers || []).map(
    (a) => `- [Client Answer] Q: ${a.questionText} | A: "${a.answerText}"`
  );
  return [...confirmed, ...unclear, ...answers].join('\n');
}

/**
 * Conservative rule-based conflict & dependency validation fallback.
 * Never fabricates unsupported conflicts or dependencies.
 */
export function runRuleBasedValidation(project) {
  const original = project.originalRequest || '';
  const answersText = (project.answers || []).map((a) => a.answerText).join('\n');
  const fullText = `${original}\n${answersText}`;
  const sentences = fullText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const findQuote = (regex) => sentences.find((s) => regex.test(s)) || '';

  const conflicts = [];

  // 1. Admin-only vs Public access
  const adminOnlyQ = findQuote(/\b(only\s+(to\s+|for\s+)?admin(istrator)?s?|admin(istrator)?s?\s+only|internal\s+only|private\s+only|restricted\s+to\s+admin(istrator)?s?)\b/i);
  const publicQ = findQuote(/\b(public\s+access|open\s+to\s+(everyone|the\s+public|all\s+users)|anyone\s+can\s+(access|view|use)|without\s+login|guest\s+access)\b/i);
  if (adminOnlyQ && publicQ) {
    conflicts.push({
      id: makeId('cnf_val'),
      title: 'Access Control Contradiction: Admin-Only vs. Public Access',
      relatedRequirements: ['Admin-only access restriction', 'Public / open user access'],
      sourceQuotes: [adminOnlyQ, publicQ],
      explanation:
        'One statement restricts the system to administrators/internal users while another requests public or open access. Clarify which pages or routes are public vs. restricted.',
      severity: 'High',
      suggestedQuestion: 'Which specific pages should be publicly accessible, and which must be restricted to administrators only?',
      resolutionStatus: 'Unresolved',
      resolutionNote: '',
      resolvedAt: null,
      isSuggestion: true,
    });
  }

  // 2. Mobile-only vs Desktop-only
  const mobileOnlyQ = findQuote(/\b(mobile[- ]only|only\s+for\s+mobile|phones?\s+only)\b/i);
  const desktopOnlyQ = findQuote(/\b(desktop[- ]only|only\s+for\s+desktop|pc\s+only)\b/i);
  if (mobileOnlyQ && desktopOnlyQ) {
    conflicts.push({
      id: makeId('cnf_val'),
      title: 'Platform Contradiction: Mobile-Only vs. Desktop-Only',
      relatedRequirements: ['Mobile-only target platform', 'Desktop-only target interface'],
      sourceQuotes: [mobileOnlyQ, desktopOnlyQ],
      explanation:
        'The request contains conflicting platform exclusivity statements (mobile-only vs. desktop-only). Determine whether a responsive web app or separate clients are required.',
      severity: 'High',
      suggestedQuestion: 'Should this application be mobile-only, desktop-only, or responsive across both mobile and desktop?',
      resolutionStatus: 'Unresolved',
      resolutionNote: '',
      resolvedAt: null,
      isSuggestion: true,
    });
  }

  // 3. No authentication vs User accounts/dashboards
  const noAuthQ = findQuote(/\b(no\s+login|without\s+(any\s+)?login|no\s+authentication|no\s+user\s+accounts?)\b/i);
  const authQ = findQuote(/\b(user\s+login|sign\s*up|register|personal\s+account|saved\s+profile|user\s+dashboard|customer\s+account)\b/i);
  if (noAuthQ && authQ) {
    conflicts.push({
      id: makeId('cnf_val'),
      title: 'Authentication Conflict: No Login vs. User Account Features',
      relatedRequirements: ['No login requirement', 'Account / personalized dashboard feature'],
      sourceQuotes: [noAuthQ, authQ],
      explanation:
        'Personalized accounts or dashboards normally require authentication, which conflicts with the statement requesting no login.',
      severity: 'High',
      suggestedQuestion: 'Do users need accounts to save personal data, or should the app operate completely anonymously without login?',
      resolutionStatus: 'Unresolved',
      resolutionNote: '',
      resolvedAt: null,
      isSuggestion: true,
    });
  }

  // 4. Offline-only vs real-time / online sync
  const offlineQ = findQuote(/\b(offline[- ]only|no\s+internet|without\s+internet)\b/i);
  const onlineQ = findQuote(/\b(real[- ]time|live\s+sync|cloud\s+sync|online\s+payment|multi[- ]user\s+collaboration)\b/i);
  if (offlineQ && onlineQ) {
    conflicts.push({
      id: makeId('cnf_val'),
      title: 'Connectivity Conflict: Offline-Only vs. Online Real-Time Features',
      relatedRequirements: ['Offline-only requirement', 'Real-time / cloud sync / online payments'],
      sourceQuotes: [offlineQ, onlineQ],
      explanation:
        'Offline-only operation cannot directly run real-time synchronization or live payment gateways without internet connectivity.',
      severity: 'High',
      suggestedQuestion: 'Should the app work offline-first and sync when reconnected, or must it operate strictly offline?',
      resolutionStatus: 'Unresolved',
      resolutionNote: '',
      resolvedAt: null,
      isSuggestion: true,
    });
  }

  // 5. Conflicting tech stacks
  const techPairs = [
    { a: /\breact\b/i, b: /\bangular\b/i, label: 'React vs. Angular' },
    { a: /\bmongodb\b/i, b: /\b(mysql|postgresql|postgres|sql\s+server)\b/i, label: 'MongoDB (NoSQL) vs. Relational SQL' },
    { a: /\bwordpress\b/i, b: /\bcustom\s+react|next\.?js\b/i, label: 'WordPress vs. Custom React/Next.js' },
  ];
  for (const pair of techPairs) {
    const qA = findQuote(pair.a);
    const qB = findQuote(pair.b);
    if (qA && qB) {
      conflicts.push({
        id: makeId('cnf_val'),
        title: `Potential Technology Conflict: ${pair.label}`,
        relatedRequirements: [pair.label.split(' vs. ')[0], pair.label.split(' vs. ')[1]],
        sourceQuotes: qA === qB ? [qA] : [qA, qB],
        explanation: `Both technologies (${pair.label}) are mentioned. Confirm whether one replaces the other or both serve distinct services.`,
        severity: 'Medium',
        suggestedQuestion: `Please confirm which primary stack should be used: ${pair.label}?`,
        resolutionStatus: 'Unresolved',
        resolutionNote: '',
        resolvedAt: null,
        isSuggestion: true,
      });
    }
  }

  // Rule-based Dependencies (only added when evidence supports both sides!)
  const dependencies = [];
  const hasAuth = /\b(login|auth|register|sign\s*up|account)\b/i.test(fullText);
  const hasProtectedArea = /\b(dashboard|admin\s+panel|profile|settings|roles?|permissions?)\b/i.test(fullText);
  const hasCart = /\b(cart|shopping\s+cart)\b/i.test(fullText);
  const hasPayment = /\b(payment|stripe|razorpay|paypal|checkout)\b/i.test(fullText);
  const hasCatalog = /\b(products?|catalog|browse|inventory)\b/i.test(fullText);
  const hasReports = /\b(report|analytics|export|pdf|summary)\b/i.test(fullText);

  if (hasProtectedArea && hasAuth) {
    dependencies.push({
      id: makeId('dep'),
      requirement: 'Protected Dashboard / Admin Features',
      dependsOn: 'User Authentication & Access Control',
      explanation: 'Protected dashboards and role-restricted screens require authenticated sessions and role verification first.',
      status: 'Unresolved',
      isSuggestion: true,
    });
  }
  if (hasCart && hasCatalog) {
    dependencies.push({
      id: makeId('dep'),
      requirement: 'Shopping Cart Functionality',
      dependsOn: 'Product Catalog & Data Model',
      explanation: 'Adding items to a cart requires defined product items, identifiers, and pricing structure first.',
      status: 'Unresolved',
      isSuggestion: true,
    });
  }
  if (hasPayment && (hasCart || hasCatalog)) {
    dependencies.push({
      id: makeId('dep'),
      requirement: 'Payment & Checkout Integration',
      dependsOn: hasCart ? 'Shopping Cart & Order Management' : 'Order / Pricing Structure',
      explanation: 'Payment processing depends on validated order totals, currency rules, and order record persistence.',
      status: 'Unresolved',
      isSuggestion: true,
    });
  }
  if (hasReports) {
    dependencies.push({
      id: makeId('dep'),
      requirement: 'Reporting & Export Module',
      dependsOn: 'Structured Stored Project Data',
      explanation: 'Generating accurate reports and exports requires finalized database schemas and persisted records.',
      status: 'Unresolved',
      isSuggestion: true,
    });
  }

  const score = computeCompletenessScore(project, { conflicts, dependencies });
  const missingInfo = (project.analysis?.missing || []).map((m) => `${m.field}: ${m.whyItMatters}`);

  const recommendations = [];
  if (conflicts.length > 0) {
    recommendations.push(`Resolve the ${conflicts.length} detected requirement conflict(s) with the client before committing to implementation.`);
  }
  if (score.overall < 70) {
    recommendations.push('Collect answers for High-priority missing requirements (timeline, user roles, payments, acceptance criteria) to raise project readiness above 70%.');
  }
  if ((project.analysis?.unclear || []).length > 0) {
    recommendations.push(`Clarify ${project.analysis.unclear.length} ambiguous requirement(s) so all scope statements are measurable and testable.`);
  }
  if (recommendations.length === 0) {
    recommendations.push('Share this brief via the Client Collaboration Portal for explicit requirement-by-requirement client approval.');
  }

  return {
    mode: 'rule-based',
    model: 'rule-based-validation-v1',
    notice: env.isGeminiConfigured()
      ? 'Rule-Based Fallback Mode: Gemini AI validation was unavailable, so conservative pattern-based checks were used.'
      : 'Basic Rule-Based Validation Mode: GEMINI_API_KEY is not configured in server/.env. Checks below use deterministic rules only.',
    validatedAt: new Date(),
    completenessScore: score.overall,
    categoryScores: score.categories,
    conflicts,
    dependencies,
    missingInfo,
    recommendations,
  };
}

function buildValidationPrompt(project) {
  return `You are Briefify AI's Advanced Requirement Validation Engine.

STRICT RULES:
1. Analyze ONLY the supplied project information below.
2. NEVER invent requirements or assume unspecified budget/timeline.
3. For every conflict, cite EXACT verbatim quotes from the source text in "sourceQuotes".
4. Do NOT decide which conflicting requirement is correct — flag it for manual resolution.
5. Only list dependencies supported by the supplied requirements. Label them as suggestions.
6. Return ONLY valid JSON (no markdown fences).

Project: ${project.projectName} (${project.category})
Original Client Request:
"""
${project.originalRequest || ''}
"""

Extracted Requirements & Client Answers:
${buildCombinedEvidenceText(project) || 'None yet.'}

Return JSON with this exact schema:
{
  "conflicts": [
    {
      "title": "Short conflict title",
      "relatedRequirements": ["Requirement A", "Requirement B"],
      "sourceQuotes": ["Exact quote A", "Exact quote B"],
      "explanation": "Why these two statements may contradict each other",
      "severity": "High | Medium | Low",
      "suggestedQuestion": "Question to ask the client to resolve this conflict"
    }
  ],
  "dependencies": [
    {
      "requirement": "Requirement that depends on another",
      "dependsOn": "Prerequisite requirement",
      "explanation": "Why the dependency exists based on the supplied scope"
    }
  ],
  "recommendations": [
    "Actionable next step for the project owner (do not invent confirmed requirements)"
  ]
}`;
}

export async function runRequirementValidation(project) {
  if (!env.isGeminiConfigured()) {
    return runRuleBasedValidation(project);
  }

  const prompt = buildValidationPrompt(project);
  const allSource = `${project.originalRequest || ''}\n${(project.answers || []).map((a) => a.answerText).join('\n')}`;

  try {
    const { text, modelName } = await generateGeminiJson(prompt, { timeoutMs: 15000, temperature: 0.1 });
    const parsed = extractJsonBlock(text);
    const conflicts = safeArr(parsed.conflicts)
      .filter((c) => safeStr(c?.title))
      .map((c) => {
        const quotes = safeArr(c.sourceQuotes)
          .map((q) => safeStr(q))
          .filter(Boolean);
        const verifiedQuotes = quotes.filter((q) => quoteExistsInSource(q, allSource));
        return {
          id: makeId('cnf_val'),
          title: safeStr(c.title),
          relatedRequirements: safeArr(c.relatedRequirements).map((r) => safeStr(r)).filter(Boolean),
          sourceQuotes: verifiedQuotes.length > 0 ? verifiedQuotes : quotes,
          explanation: safeStr(c.explanation),
          severity: ['High', 'Medium', 'Low'].includes(c.severity) ? c.severity : 'Medium',
          suggestedQuestion: safeStr(c.suggestedQuestion),
          resolutionStatus: 'Unresolved',
          resolutionNote: '',
          resolvedAt: null,
          isSuggestion: true,
        };
      });

    const dependencies = safeArr(parsed.dependencies)
      .filter((d) => safeStr(d?.requirement) && safeStr(d?.dependsOn))
      .map((d) => ({
        id: makeId('dep'),
        requirement: safeStr(d.requirement),
        dependsOn: safeStr(d.dependsOn),
        explanation: safeStr(d.explanation),
        status: 'Unresolved',
        isSuggestion: true,
      }));

    const score = computeCompletenessScore(project, { conflicts, dependencies });
    const missingInfo = (project.analysis?.missing || []).map((m) => `${m.field}: ${m.whyItMatters}`);
    const recommendations = safeArr(parsed.recommendations).map((r) => safeStr(r)).filter(Boolean);

    return {
      mode: 'gemini',
      model: modelName,
      notice: `Validated with Google Gemini AI (${modelName}). Conflicts and dependencies are AI-generated suggestions grounded in your project data.`,
      validatedAt: new Date(),
      completenessScore: score.overall,
      categoryScores: score.categories,
      conflicts,
      dependencies,
      missingInfo,
      recommendations: recommendations.length
        ? recommendations
        : ['Review any unresolved conflicts and share the brief with the client for approval.'],
    };
  } catch (lastErr) {
    const fallback = runRuleBasedValidation(project);
    const safeMsg = String(lastErr?.message || 'Gemini unavailable').replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]');
    fallback.notice = `Rule-Based Fallback Mode — Gemini validation failed (${safeMsg}). Conservative deterministic checks were run instead.`;
    return fallback;
  }
}
