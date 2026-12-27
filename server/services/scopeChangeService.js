import crypto from 'crypto';
import { env } from '../config/env.js';
import { computeChangeSummary } from '../utils/diffHelper.js';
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
    throw new Error('AI scope impact response did not contain valid JSON.');
  }
}

function safeStr(v, fb = '') {
  return typeof v === 'string' ? v.trim() : fb;
}

function safeArr(v) {
  return Array.isArray(v) ? v : [];
}

const IMPACT_CATEGORIES = [
  'Scope Impact',
  'Development Effort Impact',
  'Timeline Impact',
  'Deliverable Impact',
  'Technical Complexity Impact',
  'Dependencies Affected',
  'Potential Risks',
];

function buildRuleBasedImpacts(diff, hasTimelineInfo) {
  const addedCount = (diff.added || []).length;
  const removedCount = (diff.removed || []).length;
  const modifiedCount = (diff.modified || []).length;
  const totalChanges = addedCount + removedCount + modifiedCount;

  const delivChanges =
    (diff.deliverableChanges?.added || []).length +
    (diff.deliverableChanges?.removed || []).length +
    (diff.deliverableChanges?.modified || []).length;

  const constraintChanges =
    (diff.constraintChanges?.added || []).length +
    (diff.constraintChanges?.removed || []).length;

  const scopeSeverity = addedCount >= 3 || removedCount >= 2 ? 'High' : totalChanges >= 2 ? 'Medium' : 'Low';

  const evidenceSummary = [
    ...(diff.added || []).slice(0, 3).map((a) => `Added: ${a.label}`),
    ...(diff.removed || []).slice(0, 3).map((r) => `Removed: ${r.label}`),
    ...(diff.modified || []).slice(0, 3).map((m) => `Modified: ${m.label}`),
  ].join('; ') || 'No significant requirement text changes detected.';

  const impacts = [
    {
      category: 'Scope Impact',
      severity: totalChanges === 0 ? 'Low' : scopeSeverity,
      explanation:
        totalChanges === 0
          ? 'No added, removed, or modified requirements between the compared versions.'
          : `${addedCount} requirement(s) added, ${removedCount} removed, and ${modifiedCount} modified.`,
      evidence: evidenceSummary,
      recommendedAction:
        totalChanges > 0
          ? 'Obtain explicit client sign-off on all added and removed scope items before implementation.'
          : 'No scope change action required.',
      isEstimate: true,
    },
    {
      category: 'Development Effort Impact',
      severity: totalChanges === 0 ? 'Low' : addedCount >= 2 ? 'High' : 'Medium',
      explanation:
        totalChanges === 0
          ? 'No additional development effort identified.'
          : 'Insufficient information to estimate exact development hours or cost. Directionally, added/modified requirements typically increase implementation and QA effort.',
      evidence: evidenceSummary,
      recommendedAction: 'Break changed requirements into engineering tasks to produce a grounded effort estimate.',
      isEstimate: true,
    },
    {
      category: 'Timeline Impact',
      severity: hasTimelineInfo && totalChanges > 0 ? scopeSeverity : 'Low',
      explanation: hasTimelineInfo
        ? totalChanges > 0
          ? 'Timeline constraints exist in the project; review changed items against target milestones. Exact schedule shift cannot be guaranteed without task sizing.'
          : 'No changes affecting current timeline constraints.'
        : 'Insufficient information to estimate timeline impact because no concrete delivery deadline is specified in the compared revisions.',
      evidence:
        (diff.timelineChanges || []).length > 0
          ? `Timeline text changed.`
          : hasTimelineInfo
            ? 'Project specifies deadline constraints.'
            : 'No deadline specified.',
      recommendedAction: 'Confirm target launch date and milestone priorities with the client.',
      isEstimate: true,
    },
    {
      category: 'Deliverable Impact',
      severity: delivChanges >= 3 ? 'High' : delivChanges >= 1 ? 'Medium' : 'Low',
      explanation:
        delivChanges > 0
          ? `${delivChanges} deliverable checklist item(s) changed between revisions.`
          : 'No explicit changes detected in the deliverables checklist.',
      evidence:
        delivChanges > 0
          ? [
              ...(diff.deliverableChanges?.added || []).map((d) => `Added: ${d.label}`),
              ...(diff.deliverableChanges?.removed || []).map((d) => `Removed: ${d.label}`),
            ].join('; ') || `${delivChanges} deliverable modification(s).`
          : 'Deliverables match between revisions.',
      recommendedAction: 'Sync and re-verify the deliverables checklist before final approval.',
      isEstimate: true,
    },
    {
      category: 'Technical Complexity Impact',
      severity: constraintChanges >= 2 || addedCount >= 3 ? 'High' : constraintChanges >= 1 || modifiedCount >= 2 ? 'Medium' : 'Low',
      explanation:
        constraintChanges > 0
          ? `${constraintChanges} technical/platform/budget constraint(s) changed, which may affect architecture choices.`
          : totalChanges > 0
            ? 'Insufficient information to estimate precise architectural complexity; review newly introduced integrations or roles.'
            : 'No technical complexity shift detected.',
      evidence: constraintChanges > 0 ? 'Constraints section updated.' : evidenceSummary,
      recommendedAction: 'Run Advanced Requirement Validation again to detect new conflicts or dependencies.',
      isEstimate: true,
    },
    {
      category: 'Dependencies Affected',
      severity: modifiedCount > 0 || removedCount > 0 ? 'Medium' : 'Low',
      explanation:
        removedCount > 0
          ? 'Removing requirements can break dependent features, checklists, or clarification answers.'
          : modifiedCount > 0
            ? 'Modified requirements may affect linked deliverables or downstream modules.'
            : 'No immediate dependency removals detected.',
      evidence: evidenceSummary,
      recommendedAction: 'Re-run dependency identification after major scope updates.',
      isEstimate: true,
    },
    {
      category: 'Potential Risks',
      severity: removedCount >= 1 || addedCount >= 2 ? 'High' : totalChanges >= 1 ? 'Medium' : 'Low',
      explanation:
        addedCount > 0
          ? 'Unapproved additions can introduce scope creep and delay delivery expectations.'
          : removedCount > 0
            ? 'Removed items should be explicitly acknowledged to avoid missed client expectations.'
            : 'Low immediate change risk.',
      evidence: evidenceSummary,
      recommendedAction: 'Share this Scope Change Report through the Client Collaboration Portal for explicit client approval.',
      isEstimate: true,
    },
  ];

  const overallImpact =
    totalChanges === 0
      ? 'Low'
      : addedCount >= 3 || removedCount >= 2
        ? 'High'
        : totalChanges >= 2
          ? 'Medium'
          : 'Low';

  return {
    overallImpact: !hasTimelineInfo && totalChanges > 0 && overallImpact === 'Low' ? 'Insufficient Information' : overallImpact,
    impacts,
    risks: [
      ...(addedCount > 0 ? [`${addedCount} added requirement(s) may cause scope creep without client sign-off.`] : []),
      ...(removedCount > 0 ? [`${removedCount} removed item(s) could create misaligned expectations if unconfirmed.`] : []),
      ...(!hasTimelineInfo ? ['No concrete deadline is defined, so timeline impact cannot be accurately quantified.'] : []),
    ],
    recommendations: [
      'Share this Scope Change Report with the client via the Client Collaboration Portal.',
      'Re-run Advanced AI Requirement Validation to catch conflicts or new dependencies.',
      'Obtain explicit approval on every newly added or modified requirement before development.',
    ],
  };
}

function buildScopeChangePrompt({ projectName, fromVersion, toVersion, diff, hasTimelineInfo }) {
  return `You are Briefify AI's Intelligent Scope Change Impact Analyst.

STRICT RULES:
1. Evaluate ONLY the actual revision differences supplied below.
2. NEVER invent exact development hours, costs, prices, or calendar delivery dates.
3. If the project does not provide sufficient information to estimate effort or timeline, state "Insufficient information to estimate" explicitly.
4. Clearly treat all assessments as ESTIMATES, not confirmed commitments.
5. Return ONLY valid JSON (no markdown fences).

Project: ${projectName}
Comparing: Revision v${fromVersion} -> Revision v${toVersion}
Has explicit timeline constraint: ${hasTimelineInfo ? 'Yes' : 'No'}

Added (${diff.added.length}): ${JSON.stringify(diff.added.slice(0, 15))}
Removed (${diff.removed.length}): ${JSON.stringify(diff.removed.slice(0, 15))}
Modified (${diff.modified.length}): ${JSON.stringify(diff.modified.slice(0, 15))}
Constraint Changes: ${JSON.stringify(diff.constraintChanges)}
Responsibility Changes: ${JSON.stringify(diff.responsibilityChanges)}
Timeline Changes: ${JSON.stringify(diff.timelineChanges)}

Return JSON with this exact schema:
{
  "overallImpact": "Low | Medium | High | Insufficient Information",
  "impacts": [
    {
      "category": "Scope Impact | Development Effort Impact | Timeline Impact | Deliverable Impact | Technical Complexity Impact | Dependencies Affected | Potential Risks",
      "severity": "Low | Medium | High",
      "explanation": "Grounded explanation (use 'Insufficient information to estimate' where applicable)",
      "evidence": "Direct reference to changed items",
      "recommendedAction": "Concrete next step"
    }
  ],
  "risks": ["Specific grounded risk"],
  "recommendations": ["Specific recommended action"]
}`;
}

export async function analyzeScopeChange({ project, fromRevision, toRevision }) {
  const prevSnap = fromRevision?.currentData || {};
  const currSnap = toRevision?.currentData || {};
  const diff = computeChangeSummary(prevSnap, currSnap);
  const hasTimelineInfo = Boolean(
    (currSnap.constraints?.deadlines || []).length > 0 ||
    (prevSnap.constraints?.deadlines || []).length > 0 ||
    (currSnap.timelineAndConstraints && !/to be confirmed/i.test(currSnap.timelineAndConstraints))
  );

  const itemsRequiringApproval = [
    ...diff.added.map((a) => `[Added] ${a.section}: ${a.label}`),
    ...diff.removed.map((r) => `[Removed] ${r.section}: ${r.label}`),
    ...diff.modified
      .filter((m) => ['Confirmed Requirements', 'Unclear Requirements', 'Deliverables', 'Timeline & Constraints'].includes(m.section))
      .map((m) => `[Modified] ${m.section}: ${m.label}`),
  ];

  let result;
  let analysisMode = 'rule-based';
  let analysisModel = 'rule-based-scope-impact-v1';
  let analysisNotice =
    'Basic Rule-Based Scope Impact Estimate: GEMINI_API_KEY is not configured in server/.env. Impact assessments below are conservative estimates based strictly on detected revision differences.';

  if (env.isGeminiConfigured()) {
    const prompt = buildScopeChangePrompt({
      projectName: project.projectName,
      fromVersion: fromRevision.versionNumber,
      toVersion: toRevision.versionNumber,
      diff,
      hasTimelineInfo,
    });

    try {
      const { text, modelName } = await generateGeminiJson(prompt, { timeoutMs: 15000, temperature: 0.1 });
      const parsed = extractJsonBlock(text);

      const parsedImpacts = safeArr(parsed.impacts)
        .filter((i) => safeStr(i?.category))
        .map((i) => ({
          category: safeStr(i.category),
          severity: ['Low', 'Medium', 'High'].includes(i.severity) ? i.severity : 'Medium',
          explanation: safeStr(i.explanation, 'Insufficient information to estimate'),
          evidence: safeStr(i.evidence),
          recommendedAction: safeStr(i.recommendedAction),
          isEstimate: true,
        }));

      const fallbackImpacts = buildRuleBasedImpacts(diff, hasTimelineInfo).impacts;
      const mergedImpacts = IMPACT_CATEGORIES.map((cat) => {
        const found = parsedImpacts.find((p) => p.category.toLowerCase() === cat.toLowerCase());
        return found || fallbackImpacts.find((f) => f.category === cat);
      });

      result = {
        overallImpact: ['Low', 'Medium', 'High', 'Insufficient Information'].includes(parsed.overallImpact)
          ? parsed.overallImpact
          : 'Medium',
        impacts: mergedImpacts,
        risks: safeArr(parsed.risks).map((r) => safeStr(r)).filter(Boolean),
        recommendations: safeArr(parsed.recommendations).map((r) => safeStr(r)).filter(Boolean),
      };
      analysisMode = 'gemini';
      analysisModel = modelName;
      analysisNotice = `Generated with Google Gemini AI (${modelName}). All impact assessments are estimates — not confirmed commitments.`;
    } catch (lastErr) {
      result = buildRuleBasedImpacts(diff, hasTimelineInfo);
      const safeMsg = String(lastErr?.message || 'Gemini unavailable').replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]');
      analysisNotice = `Rule-Based Fallback Mode — Gemini scope impact failed (${safeMsg}). Conservative deterministic estimates are displayed instead.`;
    }
  } else {
    result = buildRuleBasedImpacts(diff, hasTimelineInfo);
  }

  return {
    id: makeId('scr'),
    title: `Scope Change Report: v${fromRevision.versionNumber} → v${toRevision.versionNumber}`,
    fromVersion: fromRevision.versionNumber,
    toVersion: toRevision.versionNumber,
    changeSummary: {
      headline: diff.headline,
      addedCount: diff.added.length,
      removedCount: diff.removed.length,
      modifiedCount: diff.modified.length,
      unchangedCount: diff.unchanged.length,
    },
    diffDetails: diff,
    impacts: result.impacts,
    overallImpact: result.overallImpact,
    risks: result.risks,
    recommendations: result.recommendations,
    itemsRequiringApproval,
    analysisMode,
    analysisModel,
    analysisNotice,
    customNotes: '',
    sharedWithClient: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
