import React, { useState, useEffect } from 'react';
import {
  Save,
  Copy,
  FileDown,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils/formatters.js';

export default function BriefEditor({
  project,
  onSaveBrief,
  onRegenerateBrief,
  onCopyBrief,
  onDownloadPdf,
  onOpenApproval,
  saving,
}) {
  const brief = project.brief || {};
  const analysis = project.analysis || {};

  const [form, setForm] = useState({
    title: brief.title || `${project.projectName} — Project Requirements Document`,
    overview: brief.overview || '',
    objectives: brief.objectives || '',
    functionalRequirements: (brief.functionalRequirements || []).join('\n'),
    nonFunctionalRequirements: (brief.nonFunctionalRequirements || []).join('\n'),
    clientResponsibilities: (brief.clientResponsibilities || []).join('\n'),
    developerResponsibilities: (brief.developerResponsibilities || []).join('\n'),
    timelineAndConstraints: brief.timelineAndConstraints || '',
    pendingClarifications: (brief.pendingClarifications || []).join('\n'),
    suggestions: (brief.suggestions || []).join('\n'),
    customNotes: brief.customNotes || '',
  });

  useEffect(() => {
    const b = project.brief || {};
    setForm({
      title: b.title || `${project.projectName} — Project Requirements Document`,
      overview: b.overview || '',
      objectives: b.objectives || '',
      functionalRequirements: (b.functionalRequirements || []).join('\n'),
      nonFunctionalRequirements: (b.nonFunctionalRequirements || []).join('\n'),
      clientResponsibilities: (b.clientResponsibilities || []).join('\n'),
      developerResponsibilities: (b.developerResponsibilities || []).join('\n'),
      timelineAndConstraints: b.timelineAndConstraints || '',
      pendingClarifications: (b.pendingClarifications || []).join('\n'),
      suggestions: (b.suggestions || []).join('\n'),
      customNotes: b.customNotes || '',
    });
  }, [project]);

  const toLines = (str) =>
    String(str)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async () => {
    await onSaveBrief({
      title: form.title.trim(),
      overview: form.overview,
      objectives: form.objectives,
      functionalRequirements: toLines(form.functionalRequirements),
      nonFunctionalRequirements: toLines(form.nonFunctionalRequirements),
      clientResponsibilities: toLines(form.clientResponsibilities),
      developerResponsibilities: toLines(form.developerResponsibilities),
      timelineAndConstraints: form.timelineAndConstraints,
      pendingClarifications: toLines(form.pendingClarifications),
      suggestions: toLines(form.suggestions),
      customNotes: form.customNotes,
    });
  };

  return (
    <div className="space-y-5 print-container">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-[#155B36]/10 p-4 shadow-soft flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={brief.approvalStatus === 'Approved' ? 'Approved' : 'Ready for Review'} />
          <span className="text-sm text-slate-500">
            Version v{project.currentVersion || 1}
            {brief.lastEditedAt ? ` • Edited ${formatDate(brief.lastEditedAt, true)}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRegenerateBrief}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync from Evidence
          </button>
          <button
            type="button"
            onClick={onCopyBrief}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36]"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Brief
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36]"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-sm font-bold"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={onOpenApproval}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#103D29] hover:bg-[#155B36] text-white text-sm font-semibold"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#78B943]" />
            Final Review & Approve
          </button>
        </div>
      </div>

      {/* Editable PRD Document Surface */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 shadow-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-5 space-y-2">
          <label className="no-print block text-sm font-bold uppercase tracking-wider text-[#155B36]">
            Document Title
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full text-xl sm:text-2xl font-extrabold text-[#103D29] bg-transparent border border-transparent hover:border-slate-200 focus:border-[#78B943] rounded-xl px-2 py-1 -mx-2 outline-none"
          />
          <div className="flex flex-wrap gap-3 text-sm text-slate-600">
            <span><strong>Project:</strong> {project.projectName}</span>
            <span><strong>Category:</strong> {project.category}</span>
            <span><strong>Client:</strong> {project.clientName || 'To Be Confirmed'}</span>
            <span><strong>Approval:</strong> {brief.approvalStatus || 'Pending Review'}</span>
          </div>
        </div>

        {/* Summary Counts Strip */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
            <p className="text-xl font-extrabold text-emerald-700">{(analysis.confirmed || []).length}</p>
            <p className="text-sm font-semibold text-emerald-900">Confirmed Requirements</p>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <p className="text-xl font-extrabold text-amber-700">{(analysis.unclear || []).length}</p>
            <p className="text-sm font-semibold text-amber-900">Unclear (To Be Confirmed)</p>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-200 p-3">
            <p className="text-xl font-extrabold text-red-700">{(analysis.missing || []).length}</p>
            <p className="text-sm font-semibold text-red-900">Missing Information</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
              1. Project Overview
            </label>
            <textarea
              rows={4}
              value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px] leading-relaxed"
            />
          </div>
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
              2. Project Objectives
            </label>
            <textarea
              rows={4}
              value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px] leading-relaxed"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-emerald-800 mb-1.5">
              3. Functional Requirements (one per line)
            </label>
            <textarea
              rows={5}
              value={form.functionalRequirements}
              onChange={(e) => setForm({ ...form, functionalRequirements: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/30 focus:bg-white focus:border-[#78B943] outline-none text-[15px] leading-relaxed"
            />
          </div>
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-emerald-800 mb-1.5">
              4. Non-Functional Requirements (one per line)
            </label>
            <textarea
              rows={5}
              value={form.nonFunctionalRequirements}
              onChange={(e) => setForm({ ...form, nonFunctionalRequirements: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/30 focus:bg-white focus:border-[#78B943] outline-none text-[15px] leading-relaxed"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
              5. Client Responsibilities (one per line)
            </label>
            <textarea
              rows={3}
              value={form.clientResponsibilities}
              onChange={(e) => setForm({ ...form, clientResponsibilities: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px]"
            />
          </div>
          <div>
            <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
              6. Developer Responsibilities (one per line)
            </label>
            <textarea
              rows={3}
              value={form.developerResponsibilities}
              onChange={(e) => setForm({ ...form, developerResponsibilities: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
            7. Timeline and Constraints
          </label>
          <textarea
            rows={3}
            value={form.timelineAndConstraints}
            onChange={(e) => setForm({ ...form, timelineAndConstraints: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-wider text-amber-800 mb-1.5">
            8. Pending Clarifications & Open Items (To Be Confirmed)
          </label>
          <textarea
            rows={5}
            value={form.pendingClarifications}
            onChange={(e) => setForm({ ...form, pendingClarifications: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50/30 focus:bg-white focus:border-amber-400 outline-none text-[15px]"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
            <Sparkles className="w-4 h-4 text-[#155B36]" />
            9. Suggestions (Separate from Confirmed Scope — Not Approved Facts)
          </div>
          <textarea
            rows={3}
            value={form.suggestions}
            onChange={(e) => setForm({ ...form, suggestions: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:border-[#78B943] outline-none text-[15px]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold uppercase tracking-wider text-[#155B36] mb-1.5">
            10. Custom Notes
          </label>
          <textarea
            rows={3}
            value={form.customNotes}
            onChange={(e) => setForm({ ...form, customNotes: e.target.value })}
            placeholder="Add meeting notes, references, or assumptions discussed with the client..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F4]/50 focus:bg-white focus:border-[#78B943] outline-none text-[15px]"
          />
        </div>
      </div>
    </div>
  );
}
