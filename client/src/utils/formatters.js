export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(value);
}

export function buildBriefPlainText(project) {
  if (!project) return '';
  const brief = project.brief || {};
  const analysis = project.analysis || {};
  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const answers = project.answers || [];
  const deliverables = project.deliverables || [];

  const lines = [
    `BRIEFIFY AI — PROJECT REQUIREMENTS DOCUMENT`,
    `==================================================`,
    `Title: ${brief.title || project.projectName}`,
    `Project: ${project.projectName} (${project.category})`,
    `Client: ${project.clientName || 'To Be Confirmed'}`,
    `Approval Status: ${brief.approvalStatus || 'Pending Review'}`,
    `Project Status: ${project.status}`,
    `Version: v${project.currentVersion || 1}`,
    `Generated: ${formatDate(new Date(), true)}`,
    ``,
    `ORIGINAL CLIENT REQUEST (SOURCE OF TRUTH)`,
    `--------------------------------------------------`,
    project.originalRequest || '',
    ``,
    `1. PROJECT OVERVIEW`,
    brief.overview || 'To Be Confirmed',
    ``,
    `2. PROJECT OBJECTIVES`,
    brief.objectives || 'To Be Confirmed',
    ``,
    `3. CONFIRMED REQUIREMENTS (${confirmed.length})`,
    ...(confirmed.length
      ? confirmed.map((c, i) => `  ${i + 1}. [${c.category}] ${c.title}: ${c.description}\n     Evidence: "${c.sourceQuote}"`)
      : ['  None confirmed yet.']),
    ``,
    `4. UNCLEAR REQUIREMENTS (${unclear.length})`,
    ...(unclear.length
      ? unclear.map((u, i) => `  ${i + 1}. ${u.title}\n     Phrase: "${u.originalPhrase}"\n     Why unclear: ${u.whyUnclear}\n     Needed: ${u.informationNeeded}`)
      : ['  None flagged.']),
    ``,
    `5. MISSING INFORMATION (${missing.length})`,
    ...(missing.length
      ? missing.map((m, i) => `  ${i + 1}. ${m.field} — ${m.whyItMatters}`)
      : ['  No missing decisions detected.']),
    ``,
    `6. FUNCTIONAL REQUIREMENTS`,
    ...(brief.functionalRequirements || ['To Be Confirmed']).map((f) => `  - ${f}`),
    ``,
    `7. NON-FUNCTIONAL REQUIREMENTS`,
    ...(brief.nonFunctionalRequirements || ['To Be Confirmed']).map((f) => `  - ${f}`),
    ``,
    `8. DELIVERABLES CHECKLIST`,
    ...(deliverables.length
      ? deliverables.map((d) => `  [${d.completionStatus === 'Completed' ? 'x' : ' '}] (${d.classification}) ${d.title}${d.sourceEvidence ? ` — Evidence: "${d.sourceEvidence}"` : ''}`)
      : ['  To Be Confirmed']),
    ``,
    `9. CLIENT RESPONSIBILITIES`,
    ...(brief.clientResponsibilities || ['To Be Confirmed']).map((r) => `  - ${r}`),
    ``,
    `10. DEVELOPER RESPONSIBILITIES`,
    ...(brief.developerResponsibilities || ['To Be Confirmed']).map((r) => `  - ${r}`),
    ``,
    `11. TIMELINE & CONSTRAINTS`,
    brief.timelineAndConstraints || 'To Be Confirmed',
    ``,
    `12. RECORDED CLIENT ANSWERS (${answers.length})`,
    ...(answers.length
      ? answers.map((a, i) => `  ${i + 1}. Q: ${a.questionText}\n     A: ${a.answerText} (${a.resolved ? 'Resolved' : 'Recorded'})`)
      : ['  No client answers recorded yet.']),
    ``,
    `13. SUGGESTIONS (NON-CONFIRMED AI / SYSTEM RECOMMENDATIONS)`,
    ...((brief.suggestions || []).length
      ? brief.suggestions.map((s) => `  - ${s}`)
      : ['  None']),
    ...(brief.customNotes ? ['', '14. CUSTOM NOTES', brief.customNotes] : []),
  ];

  return lines.join('\n');
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}
