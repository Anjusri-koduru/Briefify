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
  doc.text(String(project.projectName || '').slice(0, 26), margin + 14, y + 36);
  doc.text(String(project.category || '').slice(0, 22), margin + 170, y + 36);
  doc.text(String(project.clientName || 'To Be Confirmed').slice(0, 18), margin + 305, y + 36);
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
