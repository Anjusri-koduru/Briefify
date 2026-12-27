import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from './formatters.js';

const DEEP_GREEN = [16, 61, 41];
const DARK_GREEN = [21, 91, 54];
const PRIMARY_GREEN = [120, 185, 67];
const LIGHT_GREEN = [234, 245, 223];
const TEXT_DARK = [24, 34, 28];
const TEXT_MUTED = [95, 108, 100];

export function exportBriefToPdf(project) {
  if (!project) return;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed = 60) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 56;
    }
  };

  const addSectionTitle = (number, title, accent = DARK_GREEN) => {
    ensureSpace(46);
    y += 14;
    doc.setFillColor(...accent);
    doc.rect(margin, y, 4, 18, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...DEEP_GREEN);
    doc.text(`${number}. ${title}`, margin + 12, y + 13);
    y += 28;
  };

  const addWrappedParagraph = (text, color = TEXT_DARK, fontSize = 9.5) => {
    if (!text) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), contentWidth);
    for (const line of lines) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  // Cover Header Banner
  doc.setFillColor(...DEEP_GREEN);
  doc.rect(0, 0, pageWidth, 122, 'F');
  doc.setFillColor(...PRIMARY_GREEN);
  doc.rect(0, 118, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('Briefify AI', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...LIGHT_GREEN);
  doc.text('From Simple Ideas to Complete Project Requirements', margin, 58);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(
    project.brief?.title || `${project.projectName} — Project Requirements Document`,
    contentWidth
  );
  doc.text(titleLines[0], margin, 88);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 235, 224);
  doc.text(
    `Generated: ${formatDate(new Date(), true)}   |   Version: v${project.currentVersion || 1}   |   Status: ${project.brief?.approvalStatus || project.status}`,
    margin,
    106
  );

  y = 148;

  // Metadata Box
  doc.setFillColor(...LIGHT_GREEN);
  doc.roundedRect(margin, y, contentWidth, 54, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...DARK_GREEN);
  doc.text('PROJECT', margin + 14, y + 18);
  doc.text('CATEGORY', margin + 170, y + 18);
  doc.text('CLIENT', margin + 305, y + 18);
  doc.text('APPROVAL STATUS', margin + 415, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(String(project.projectName || '').slice(0, 32), margin + 14, y + 36);
  doc.text(String(project.category || '').slice(0, 24), margin + 170, y + 36);
  doc.text(String(project.clientName || 'To Be Confirmed').slice(0, 20), margin + 305, y + 36);
  doc.text(String(project.brief?.approvalStatus || 'Pending Review'), margin + 415, y + 36);
  y += 68;

  // 1. Project Overview & Original Request
  addSectionTitle('1', 'Project Overview & Original Client Request');
  addWrappedParagraph(project.brief?.overview || 'To Be Confirmed.');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...DARK_GREEN);
  ensureSpace(24);
  doc.text('Original Client Request (Primary Source of Truth):', margin, y);
  y += 14;
  addWrappedParagraph(`"${project.originalRequest || ''}"`, TEXT_MUTED, 9);

  // Summary Metrics Strip
  const confirmed = project.analysis?.confirmed || [];
  const unclear = project.analysis?.unclear || [];
  const missing = project.analysis?.missing || [];
  const questions = project.questions || [];
  const answers = project.answers || [];
  const deliverables = project.deliverables || [];

  ensureSpace(64);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Confirmed', 'Unclear', 'Missing', 'Questions', 'Client Answers']],
    body: [[confirmed.length, unclear.length, missing.length, questions.length, answers.length]],
    theme: 'grid',
    headStyles: { fillColor: DARK_GREEN, fontSize: 9, halign: 'center' },
    bodyStyles: { fontSize: 10, fontStyle: 'bold', halign: 'center', textColor: DEEP_GREEN },
  });
  y = doc.lastAutoTable.finalY + 12;

  // 2. Confirmed Requirements
  addSectionTitle('2', `Confirmed Requirements (${confirmed.length})`, [22, 163, 74]);
  if (confirmed.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Requirement', 'Category', 'Supporting Source Quotation']],
      body: confirmed.map((c) => [
        `${c.title}\n${c.description || ''}`.trim(),
        c.category || 'Functional',
        c.sourceQuote ? `"${c.sourceQuote}"` : 'Added manually',
      ]),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: [22, 101, 52], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 0: { cellWidth: 190 }, 1: { cellWidth: 90 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('No confirmed requirements have been recorded yet.', TEXT_MUTED);
  }

  // 3. Unclear Requirements
  addSectionTitle('3', `Unclear Requirements (${unclear.length})`, [217, 119, 6]);
  if (unclear.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Item', 'Original Phrase', 'Why Unclear / Needed']],
      body: unclear.map((u) => [
        u.title,
        u.originalPhrase ? `"${u.originalPhrase}"` : '—',
        `${u.whyUnclear || ''}\nNeeded: ${u.informationNeeded || ''}`.trim(),
      ]),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: [180, 83, 9], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 0: { cellWidth: 120 }, 1: { cellWidth: 155 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('No unclear requirements remain.', TEXT_MUTED);
  }

  // 4. Missing Information
  addSectionTitle('4', `Missing Information (${missing.length})`, [220, 38, 38]);
  if (missing.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Missing Field', 'Category', 'Why It Matters']],
      body: missing.map((m) => [m.field, m.category || 'Scope', m.whyItMatters || 'To Be Confirmed']),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: [185, 28, 28], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 0: { cellWidth: 150 }, 1: { cellWidth: 95 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('No missing requirements are flagged.', TEXT_MUTED);
  }

  // 5. Clarification Questions
  addSectionTitle('5', `Clarification Questions (${questions.length})`);
  if (questions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Question', 'Related Item', 'Status']],
      body: questions.map((q) => [
        q.priority || 'Medium',
        q.questionText,
        q.relatedRequirement || 'General',
        q.answerStatus || 'Pending',
      ]),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: DARK_GREEN, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 0: { cellWidth: 58 }, 2: { cellWidth: 115 }, 3: { cellWidth: 68 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('No clarification questions generated.', TEXT_MUTED);
  }

  // 6. Client Answers
  addSectionTitle('6', `Recorded Client Answers (${answers.length})`);
  if (answers.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Question', 'Client Answer (Preserved Evidence)', 'Status']],
      body: answers.map((a) => [
        a.questionText || a.relatedRequirementTitle || 'Clarification',
        a.answerText,
        a.resolved ? 'Resolved' : 'Recorded',
      ]),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: DARK_GREEN, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.2, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 2: { cellWidth: 68 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('No client answers recorded yet.', TEXT_MUTED);
  }

  // 7. Deliverables Checklist
  addSectionTitle('7', `Deliverables Checklist (${deliverables.length})`);
  if (deliverables.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Deliverable', 'Classification', 'Status', 'Evidence']],
      body: deliverables.map((d) => [
        d.title,
        d.classification,
        d.completionStatus,
        d.sourceEvidence ? `"${d.sourceEvidence}"` : 'To Be Confirmed / Suggested',
      ]),
      theme: 'striped',
      rowPageBreak: 'avoid',
      headStyles: { fillColor: DARK_GREEN, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.1, textColor: TEXT_DARK, cellPadding: 6 },
      columnStyles: { 1: { cellWidth: 85 }, 2: { cellWidth: 68 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    addWrappedParagraph('Deliverables are To Be Confirmed.', TEXT_MUTED);
  }

  // 8. Responsibilities, Constraints & Approval Note
  addSectionTitle('8', 'Responsibilities, Constraints & Approval Status');
  addWrappedParagraph(
    `Client Responsibilities: ${(project.brief?.clientResponsibilities || ['To Be Confirmed']).join(' | ')}`
  );
  addWrappedParagraph(
    `Developer Responsibilities: ${(project.brief?.developerResponsibilities || ['To Be Confirmed']).join(' | ')}`
  );
  addWrappedParagraph(`Timeline & Constraints: ${project.brief?.timelineAndConstraints || 'To Be Confirmed'}`);
  if (project.brief?.customNotes) {
    addWrappedParagraph(`Notes: ${project.brief.customNotes}`);
  }
  addWrappedParagraph(
    `Approval Status: ${project.brief?.approvalStatus || 'Pending Review'}${
      project.brief?.approvedAt ? ` (Approved on ${formatDate(project.brief.approvedAt, true)})` : ''
    }. Unresolved Missing and Unclear items are never auto-converted into Confirmed requirements upon approval.`,
    DARK_GREEN,
    9
  );

  // Add running headers & footers with page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    if (i > 1) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(`Briefify AI  |  ${project.projectName}`, margin, 26);
      doc.setDrawColor(220, 226, 222);
      doc.line(margin, 32, pageWidth - margin, 32);
    }
    doc.setDrawColor(220, 226, 222);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Generated by Briefify AI — Evidence-Based Project Clarity Workspace', margin, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 52, pageHeight - 22);
  }

  const safeFileName = (project.projectName || 'briefify-project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${safeFileName}-requirements-brief.pdf`);
}

export function exportScopeChangePdf(project, report) {
  if (!project || !report) return;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed = 60) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 56;
    }
  };

  const addSectionTitle = (title, accent = DARK_GREEN) => {
    ensureSpace(44);
    y += 12;
    doc.setFillColor(...accent);
    doc.rect(margin, y, 4, 18, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...DEEP_GREEN);
    doc.text(title, margin + 12, y + 13);
    y += 28;
  };

  // Header Banner
  doc.setFillColor(...DEEP_GREEN);
  doc.rect(0, 0, pageWidth, 114, 'F');
  doc.setFillColor(...PRIMARY_GREEN);
  doc.rect(0, 110, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('Briefify AI — Scope Change Report', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...LIGHT_GREEN);
  // Replace non-Latin-1 arrows (→) so built-in Helvetica renders crisply without garbled glyphs
  const pdfSafeTitle = String(report.title || `v${report.fromVersion} to v${report.toVersion}`)
    .replace(/→/g, 'to')
    .replace(/—/g, '-');
  doc.text(pdfSafeTitle, margin, 68);

  doc.setFontSize(9);
  doc.setTextColor(220, 235, 224);
  doc.text(
    `Project: ${project.projectName}   |   Overall Impact (Estimate): ${report.overallImpact}   |   Generated: ${formatDate(report.createdAt, true)}`,
    margin,
    92
  );

  y = 136;

  // Notice box
  doc.setFillColor(...LIGHT_GREEN);
  doc.roundedRect(margin, y, contentWidth, 40, 6, 6, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...DARK_GREEN);
  const noticeLines = doc.splitTextToSize(
    report.analysisNotice || 'All impact assessments are estimates — not confirmed commitments.',
    contentWidth - 24
  );
  doc.text(noticeLines.slice(0, 2), margin + 12, y + 16);
  y += 54;

  // Summary Table
  const diff = report.diffDetails || {};
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Previous Version', 'Current Version', 'Added', 'Removed', 'Modified', 'Unchanged']],
    body: [[
      `v${report.fromVersion}`,
      `v${report.toVersion}`,
      (diff.added || []).length,
      (diff.removed || []).length,
      (diff.modified || []).length,
      (diff.unchanged || []).length,
    ]],
    theme: 'grid',
    headStyles: { fillColor: DARK_GREEN, halign: 'center', fontSize: 8.5 },
    bodyStyles: { halign: 'center', fontStyle: 'bold', fontSize: 9.5, textColor: DEEP_GREEN },
  });
  y = doc.lastAutoTable.finalY + 12;

  // Added / Removed / Modified Requirements
  addSectionTitle('1. Detected Requirement Changes');
  const changeRows = [
    ...(diff.added || []).map((a) => ['Added', a.section || 'Requirement', a.label, a.detail || '']),
    ...(diff.removed || []).map((r) => ['Removed', r.section || 'Requirement', r.label, r.detail || '']),
    ...(diff.modified || []).map((m) => [
      'Modified',
      m.section || 'Requirement',
      m.label,
      `Updated between v${report.fromVersion} and v${report.toVersion}`,
    ]),
  ];
  if (changeRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Change', 'Section', 'Item', 'Summary']],
      body: changeRows,
      theme: 'striped',
      headStyles: { fillColor: DARK_GREEN, fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: TEXT_DARK, cellPadding: 5 },
      columnStyles: { 0: { cellWidth: 56 }, 1: { cellWidth: 110 } },
    });
    y = doc.lastAutoTable.finalY + 10;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('No requirement changes detected between the compared revisions.', margin, y);
    y += 18;
  }

  // Impact Assessment
  addSectionTitle('2. Scope Impact Assessment (AI Estimates)');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Severity', 'Explanation', 'Recommended Action']],
    body: (report.impacts || []).map((imp) => [
      imp.category,
      imp.severity,
      imp.explanation,
      imp.recommendedAction || '—',
    ]),
    theme: 'striped',
    headStyles: { fillColor: DARK_GREEN, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: TEXT_DARK, cellPadding: 5 },
    columnStyles: { 0: { cellWidth: 110 }, 1: { cellWidth: 55 } },
  });
  y = doc.lastAutoTable.finalY + 10;

  // Risks, Recommendations & Items Requiring Approval
  ensureSpace(140);
  addSectionTitle('3. Risks, Recommendations & Client Approval Items');
  const addList = (heading, items) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...DARK_GREEN);
    doc.text(heading, margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...TEXT_DARK);
    if (!items || items.length === 0) {
      doc.text('None identified.', margin + 8, y);
      y += 14;
      return;
    }
    for (const item of items) {
      const lines = doc.splitTextToSize(`• ${item}`, contentWidth - 12);
      for (const line of lines) {
        ensureSpace(14);
        doc.text(line, margin + 8, y);
        y += 12.5;
      }
    }
    y += 6;
  };

  addList('Potential Risks:', report.risks);
  addList('Recommended Actions:', report.recommendations);
  addList('Items Requiring Client Approval:', report.itemsRequiringApproval);
  if (report.customNotes) {
    addList('Additional Notes:', [report.customNotes]);
  }

  // Footers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(220, 226, 222);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Briefify AI — Scope Change Report (Estimates, Not Commitments)', margin, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin - 52, pageHeight - 22);
  }

  const safeName = (project.projectName || 'briefify')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${safeName}-scope-change-v${report.fromVersion}-to-v${report.toVersion}.pdf`);
}
