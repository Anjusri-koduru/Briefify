/**
 * Builds a clean, comparable snapshot of a project's key requirement data
 * for revision tracking and diff views.
 */
export function buildProjectSnapshot(project) {
  const analysis = project.analysis || {};
  return {
    projectName: project.projectName || '',
    category: project.category || '',
    status: project.status || 'Draft',
    confirmed: (analysis.confirmed || []).map((r) => ({
      id: r.id || String(r._id || ''),
      title: r.title || '',
      description: r.description || '',
      category: r.category || '',
      status: r.status || 'Confirmed',
      sourceQuote: r.sourceQuote || '',
      edited: Boolean(r.edited),
    })),
    unclear: (analysis.unclear || []).map((r) => ({
      id: r.id || String(r._id || ''),
      title: r.title || '',
      originalPhrase: r.originalPhrase || '',
      whyUnclear: r.whyUnclear || '',
      informationNeeded: r.informationNeeded || '',
      status: r.status || 'Unclear',
      edited: Boolean(r.edited),
    })),
    missing: (analysis.missing || []).map((r) => ({
      id: r.id || String(r._id || ''),
      field: r.field || '',
      whyItMatters: r.whyItMatters || '',
      status: r.status || 'Missing',
      edited: Boolean(r.edited),
    })),
    deliverables: (project.deliverables || []).map((d) => ({
      id: d.id || String(d._id || ''),
      title: d.title || '',
      description: d.description || '',
      classification: d.classification || 'Confirmed',
      completionStatus: d.completionStatus || 'Pending',
    })),
    questionsCount: (project.questions || []).length,
    answeredQuestionsCount: (project.questions || []).filter((q) => q.answerStatus !== 'Pending').length,
    answersCount: (project.answers || []).length,
    briefTitle: project.brief?.title || '',
    briefApprovalStatus: project.brief?.approvalStatus || 'Pending Review',
  };
}

function diffNamedItems(prevList = [], currList = [], keyFn, labelFn, section) {
  const added = [];
  const removed = [];
  const modified = [];

  const prevMap = new Map(prevList.map((item) => [keyFn(item), item]));
  const currMap = new Map(currList.map((item) => [keyFn(item), item]));

  for (const [key, item] of currMap.entries()) {
    if (!prevMap.has(key)) {
      added.push({
        section,
        label: labelFn(item),
        detail: item.description || item.whyUnclear || item.whyItMatters || item.completionStatus || '',
      });
    } else {
      const prevItem = prevMap.get(key);
      if (JSON.stringify(prevItem) !== JSON.stringify(item)) {
        modified.push({
          section,
          label: labelFn(item),
          before: prevItem,
          after: item,
        });
      }
    }
  }

  for (const [key, item] of prevMap.entries()) {
    if (!currMap.has(key)) {
      removed.push({
        section,
        label: labelFn(item),
        detail: item.description || item.whyUnclear || item.whyItMatters || '',
      });
    }
  }

  return { added, removed, modified };
}

export function computeChangeSummary(previousData = {}, currentData = {}) {
  const confirmedDiff = diffNamedItems(
    previousData.confirmed,
    currentData.confirmed,
    (i) => i.id || i.title,
    (i) => i.title,
    'Confirmed Requirements'
  );
  const unclearDiff = diffNamedItems(
    previousData.unclear,
    currentData.unclear,
    (i) => i.id || i.title,
    (i) => i.title,
    'Unclear Requirements'
  );
  const missingDiff = diffNamedItems(
    previousData.missing,
    currentData.missing,
    (i) => i.id || i.field,
    (i) => i.field,
    'Missing Requirements'
  );
  const deliverableDiff = diffNamedItems(
    previousData.deliverables,
    currentData.deliverables,
    (i) => i.id || i.title,
    (i) => i.title,
    'Deliverables'
  );

  const added = [
    ...confirmedDiff.added,
    ...unclearDiff.added,
    ...missingDiff.added,
    ...deliverableDiff.added,
  ];
  const removed = [
    ...confirmedDiff.removed,
    ...unclearDiff.removed,
    ...missingDiff.removed,
    ...deliverableDiff.removed,
  ];
  const modified = [
    ...confirmedDiff.modified,
    ...unclearDiff.modified,
    ...missingDiff.modified,
    ...deliverableDiff.modified,
  ];

  if (previousData.status !== currentData.status && previousData.status) {
    modified.push({
      section: 'Project Status',
      label: 'Status',
      before: previousData.status,
      after: currentData.status,
    });
  }
  if (previousData.briefTitle !== currentData.briefTitle && previousData.briefTitle !== undefined) {
    modified.push({
      section: 'Brief Document',
      label: 'Title',
      before: previousData.briefTitle,
      after: currentData.briefTitle,
    });
  }
  if (previousData.answersCount !== currentData.answersCount && previousData.answersCount !== undefined) {
    modified.push({
      section: 'Clarifications',
      label: 'Recorded Client Answers',
      before: previousData.answersCount,
      after: currentData.answersCount,
    });
  }

  const headline = `${added.length} added, ${removed.length} removed, ${modified.length} modified`;

  return {
    headline,
    added,
    removed,
    modified,
  };
}
