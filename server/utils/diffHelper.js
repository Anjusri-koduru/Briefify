/**
 * Builds a clean, comparable snapshot of a project's key requirement data
 * for revision tracking, side-by-side diffs, and scope change analysis.
 */
export function buildProjectSnapshot(project) {
  const analysis = project.analysis || {};
  const constraints = analysis.constraints || {};
  const responsibilities = analysis.responsibilities || {};

  const normalizeConstraintList = (list = []) =>
    (Array.isArray(list) ? list : []).map((c) => ({
      value: typeof c === 'string' ? c : c?.value || '',
      sourceQuote: typeof c === 'string' ? '' : c?.sourceQuote || '',
    }));

  return {
    projectName: project.projectName || '',
    category: project.category || '',
    status: project.status || 'Draft',
    originalRequest: project.originalRequest || '',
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
    constraints: {
      deadlines: normalizeConstraintList(constraints.deadlines),
      budget: normalizeConstraintList(constraints.budget),
      platforms: normalizeConstraintList(constraints.platforms),
      technologies: normalizeConstraintList(constraints.technologies),
      languages: normalizeConstraintList(constraints.languages),
      integrations: normalizeConstraintList(constraints.integrations),
      other: normalizeConstraintList(constraints.other),
    },
    responsibilities: {
      client: (project.brief?.clientResponsibilities || []).length
        ? [...project.brief.clientResponsibilities]
        : (responsibilities.client || []).map((r) => (typeof r === 'string' ? r : r?.item || '')).filter(Boolean),
      developer: (project.brief?.developerResponsibilities || []).length
        ? [...project.brief.developerResponsibilities]
        : (responsibilities.developer || []).map((r) => (typeof r === 'string' ? r : r?.item || '')).filter(Boolean),
    },
    timelineAndConstraints: project.brief?.timelineAndConstraints || '',
    questionsCount: (project.questions || []).length,
    answeredQuestionsCount: (project.questions || []).filter((q) => q.answerStatus !== 'Pending').length,
    answersCount: (project.answers || []).length,
    briefTitle: project.brief?.title || '',
    briefOverview: project.brief?.overview || '',
    briefObjectives: project.brief?.objectives || '',
    briefApprovalStatus: project.brief?.approvalStatus || 'Pending Review',
  };
}

function itemDisplayText(item = {}) {
  if (typeof item === 'string') return item;
  return item.description || item.whyUnclear || item.whyItMatters || item.value || item.sourceQuote || item.completionStatus || '';
}

function diffNamedItems(prevList = [], currList = [], keyFn, labelFn, section) {
  const added = [];
  const removed = [];
  const modified = [];
  const unchanged = [];

  const prevMap = new Map((prevList || []).map((item) => [keyFn(item), item]));
  const currMap = new Map((currList || []).map((item) => [keyFn(item), item]));

  for (const [key, item] of currMap.entries()) {
    if (!prevMap.has(key)) {
      added.push({
        section,
        id: key,
        label: labelFn(item),
        detail: itemDisplayText(item),
        before: null,
        after: item,
      });
    } else {
      const prevItem = prevMap.get(key);
      if (JSON.stringify(prevItem) !== JSON.stringify(item)) {
        modified.push({
          section,
          id: key,
          label: labelFn(item),
          detail: itemDisplayText(item),
          before: prevItem,
          after: item,
        });
      } else {
        unchanged.push({
          section,
          id: key,
          label: labelFn(item),
          detail: itemDisplayText(item),
        });
      }
    }
  }

  for (const [key, item] of prevMap.entries()) {
    if (!currMap.has(key)) {
      removed.push({
        section,
        id: key,
        label: labelFn(item),
        detail: itemDisplayText(item),
        before: item,
        after: null,
      });
    }
  }

  return { added, removed, modified, unchanged };
}

function flattenConstraintEntries(snapshot = {}) {
  const c = snapshot.constraints || {};
  const entries = [];
  for (const [group, items] of Object.entries(c)) {
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      const val = typeof item === 'string' ? item : item?.value || '';
      if (val.trim()) {
        entries.push({ key: `${group}:${val.trim().toLowerCase()}`, group, value: val.trim() });
      }
    }
  }
  return entries;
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

  // Constraints diff
  const constraintDiff = diffNamedItems(
    flattenConstraintEntries(previousData),
    flattenConstraintEntries(currentData),
    (i) => i.key,
    (i) => `${i.group}: ${i.value}`,
    'Constraints'
  );

  // Responsibilities diff
  const prevClientResp = (previousData.responsibilities?.client || []).map((t) => ({ key: `client:${t}`, label: `Client: ${t}`, value: t }));
  const currClientResp = (currentData.responsibilities?.client || []).map((t) => ({ key: `client:${t}`, label: `Client: ${t}`, value: t }));
  const prevDevResp = (previousData.responsibilities?.developer || []).map((t) => ({ key: `dev:${t}`, label: `Developer: ${t}`, value: t }));
  const currDevResp = (currentData.responsibilities?.developer || []).map((t) => ({ key: `dev:${t}`, label: `Developer: ${t}`, value: t }));

  const responsibilityDiff = diffNamedItems(
    [...prevClientResp, ...prevDevResp],
    [...currClientResp, ...currDevResp],
    (i) => i.key,
    (i) => i.label,
    'Responsibilities'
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
  const unchanged = [
    ...confirmedDiff.unchanged,
    ...unclearDiff.unchanged,
    ...missingDiff.unchanged,
    ...deliverableDiff.unchanged,
  ];

  // Track timeline, brief title, status, answers changes
  const timelineChanges = [];
  if (
    previousData.timelineAndConstraints !== undefined &&
    currentData.timelineAndConstraints !== undefined &&
    previousData.timelineAndConstraints !== currentData.timelineAndConstraints
  ) {
    const change = {
      section: 'Timeline & Constraints',
      label: 'Timeline and Constraints',
      before: previousData.timelineAndConstraints || 'To Be Confirmed',
      after: currentData.timelineAndConstraints || 'To Be Confirmed',
    };
    timelineChanges.push(change);
    modified.push(change);
  }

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

  const totalSignificant =
    added.length +
    removed.length +
    modified.length +
    constraintDiff.added.length +
    constraintDiff.removed.length +
    responsibilityDiff.added.length +
    responsibilityDiff.removed.length;

  let overallImpact = 'None';
  if (totalSignificant >= 6 || removed.length >= 2) {
    overallImpact = 'High';
  } else if (totalSignificant >= 3 || added.length >= 2 || removed.length >= 1) {
    overallImpact = 'Medium';
  } else if (totalSignificant >= 1) {
    overallImpact = 'Low';
  }

  const headline = `${added.length} added, ${removed.length} removed, ${modified.length} modified`;

  return {
    headline,
    overallImpact,
    added,
    removed,
    modified,
    unchanged,
    deliverableChanges: {
      added: deliverableDiff.added,
      removed: deliverableDiff.removed,
      modified: deliverableDiff.modified,
    },
    constraintChanges: {
      added: constraintDiff.added,
      removed: constraintDiff.removed,
    },
    responsibilityChanges: {
      added: responsibilityDiff.added,
      removed: responsibilityDiff.removed,
    },
    timelineChanges,
  };
}
