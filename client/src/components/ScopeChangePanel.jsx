import React, { useState, useEffect, useCallback } from 'react';
import {
  GitCompare,
  Sparkles,
  FileDown,
  Share2,
  Loader2,
  Trash2,
  Save,
  History,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { exportScopeChangePdf } from '../utils/pdfGenerator.js';
import { formatDate } from '../utils/formatters.js';

function renderSideText(item) {
  if (!item) return '— (Not present)';
  if (typeof item === 'string') return item;
  const parts = [];
  if (item.title || item.field || item.label) parts.push(item.title || item.field || item.label);
  if (item.description) parts.push(item.description);
  if (item.whyUnclear) parts.push(`Unclear: ${item.whyUnclear}`);
  if (item.whyItMatters) parts.push(item.whyItMatters);
  if (item.sourceQuote) parts.push(`Quote: "${item.sourceQuote}"`);
  if (item.classification) parts.push(`Classification: ${item.classification}`);
  if (item.completionStatus) parts.push(`Status: ${item.completionStatus}`);
  if (item.value) parts.push(item.value);
  return parts.join('\n') || JSON.stringify(item);
}

export default function ScopeChangePanel({ project }) {
  const toast = useToast();
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fromVersion, setFromVersion] = useState('');
  const [toVersion, setToVersion] = useState('');
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const [activeReport, setActiveReport] = useState(null);
  const [reportNotes, setReportNotes] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getScopeChangeHistory(project._id);
      const list = data.history || [];
      setHistory(list);
      setReports(data.reports || []);
      if (data.reports?.length > 0 && !activeReport) {
        setActiveReport(data.reports[0]);
        setReportNotes(data.reports[0].customNotes || '');
      }
      if (list.length >= 2) {
        const newest = list[0].versionNumber;
        const prev = list[1].versionNumber;
        setFromVersion((v) => v || String(prev));
        setToVersion((v) => v || String(newest));
      } else if (list.length === 1) {
        setFromVersion(String(list[0].versionNumber));
        setToVersion(String(list[0].versionNumber));
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [project._id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCompare = async () => {
    if (!fromVersion || !toVersion) return;
    setComparing(true);
    try {
      const data = await projectService.compareRevisions(project._id, Number(fromVersion), Number(toVersion));
      setComparison(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setComparing(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!fromVersion || !toVersion) return;
    setAnalyzing(true);
    try {
      const data = await projectService.generateScopeChangeReport(
        project._id,
        Number(fromVersion),
        Number(toVersion)
      );
      setReports(data.reports || []);
      setActiveReport(data.report);
      setReportNotes(data.report.customNotes || '');
      setComparison({
        fromVersion: data.report.fromVersion,
        toVersion: data.report.toVersion,
        diff: data.report.diffDetails,
      });
      toast.success('Scope Change Report generated!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveReport = async (patch = {}) => {
    if (!activeReport) return;
    setSavingReport(true);
    try {
      const data = await projectService.updateScopeChangeReport(project._id, activeReport.id, {
        customNotes: reportNotes,
        ...patch,
      });
      setReports(data.reports || []);
      setActiveReport(data.report);
      toast.success('Scope Change Report updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingReport(false);
    }
  };

  const handleDeleteReport = async (reportId) => {
    try {
      const data = await projectService.deleteScopeChangeReport(project._id, reportId);
      setReports(data.reports || []);
      if (activeReport?.id === reportId) {
        setActiveReport(data.reports?.[0] || null);
        setReportNotes(data.reports?.[0]?.customNotes || '');
      }
      toast.success('Report deleted.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const severityBadge = (sev) => {
    const cls =
      sev === 'High'
        ? 'bg-red-100 text-red-800 border-red-200'
        : sev === 'Medium'
          ? 'bg-amber-100 text-amber-800 border-amber-200'
          : sev === 'Insufficient Information'
            ? 'bg-slate-100 text-slate-700 border-slate-300'
            : 'bg-emerald-100 text-emerald-800 border-emerald-200';
    return <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${cls}`}>{sev}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Version Comparator Controls */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
            <GitCompare className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#103D29]">Intelligent Scope Change Analysis</h2>
            <p className="text-sm text-slate-600">
              Compare any two saved revisions side by side, detect changes across requirements, deliverables, constraints, timeline & responsibilities, and generate AI impact estimates.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading project revisions...</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-slate-500">No revisions available yet.</p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <label className="block text-sm font-semibold text-[#103D29] mb-1">Previous Revision</label>
              <select
                value={fromVersion}
                onChange={(e) => setFromVersion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
              >
                {history.map((h) => (
                  <option key={h._id} value={h.versionNumber}>
                    v{h.versionNumber} — {formatDate(h.createdAt)} ({h.updatedBy})
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[180px] flex-1">
              <label className="block text-sm font-semibold text-[#103D29] mb-1">Current / Target Revision</label>
              <select
                value={toVersion}
                onChange={(e) => setToVersion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none"
              >
                {history.map((h) => (
                  <option key={h._id} value={h.versionNumber}>
                    v{h.versionNumber} — {formatDate(h.createdAt)} ({h.updatedBy})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleCompare}
              disabled={comparing || !fromVersion || !toVersion}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#155B36]/25 bg-[#EAF5DF] hover:bg-[#dceecb] text-[#155B36] text-sm font-bold disabled:opacity-60"
            >
              {comparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
              Compare Side by Side
            </button>

            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={analyzing || !fromVersion || !toVersion}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-bold disabled:opacity-60"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#78B943]" />}
              {analyzing ? 'Analyzing Impact...' : 'Generate Impact Report'}
            </button>
          </div>
        )}
      </div>

      {/* Side-by-Side Requirement Diff */}
      {comparison && (
        <section className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-[#103D29]">
              Side-by-Side Comparison: v{comparison.fromVersion} vs. v{comparison.toVersion}
            </h3>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                +{(comparison.diff?.added || []).length} Added
              </span>
              <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200">
                −{(comparison.diff?.removed || []).length} Removed
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                ~{(comparison.diff?.modified || []).length} Modified
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                ={(comparison.diff?.unchanged || []).length} Unchanged
              </span>
            </div>
          </div>

          {(comparison.diff?.added || []).length === 0 &&
          (comparison.diff?.removed || []).length === 0 &&
          (comparison.diff?.modified || []).length === 0 ? (
            <p className="text-sm text-slate-500">No changes detected between v{comparison.fromVersion} and v{comparison.toVersion}.</p>
          ) : (
            <div className="space-y-3">
              {[
                ...(comparison.diff?.added || []).map((i) => ({ ...i, type: 'Added' })),
                ...(comparison.diff?.removed || []).map((i) => ({ ...i, type: 'Removed' })),
                ...(comparison.diff?.modified || []).map((i) => ({ ...i, type: 'Modified' })),
              ].map((chg, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2 bg-[#F5F6F4] border-b border-slate-200 flex items-center justify-between gap-2 text-sm">
                    <span className="font-bold text-[#103D29]">
                      [{chg.section}] {chg.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        chg.type === 'Added'
                          ? 'bg-emerald-600 text-white'
                          : chg.type === 'Removed'
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-500 text-white'
                      }`}
                    >
                      {chg.type}
                    </span>
                  </div>
                  <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-sm">
                    <div className={`p-3.5 whitespace-pre-wrap ${chg.type === 'Removed' ? 'bg-red-50/70 text-red-950' : 'bg-white text-slate-600'}`}>
                      <p className="text-xs font-bold uppercase text-slate-400 mb-1">v{comparison.fromVersion} (Previous)</p>
                      {renderSideText(chg.before)}
                    </div>
                    <div className={`p-3.5 whitespace-pre-wrap ${chg.type === 'Added' ? 'bg-emerald-50/70 text-emerald-950' : chg.type === 'Modified' ? 'bg-amber-50/60 text-amber-950' : 'bg-white text-slate-600'}`}>
                      <p className="text-xs font-bold uppercase text-slate-400 mb-1">v{comparison.toVersion} (Updated)</p>
                      {renderSideText(chg.after)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Saved Scope Change Reports & Impact Assessment */}
      {reports.length > 0 && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#155B36]">
              Saved Scope Change Reports ({reports.length})
            </h3>
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setActiveReport(r);
                  setReportNotes(r.customNotes || '');
                }}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${
                  activeReport?.id === r.id
                    ? 'bg-[#EAF5DF] border-[#78B943] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-[#78B943]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-bold text-[#103D29] line-clamp-1">{r.title}</span>
                  {severityBadge(r.overallImpact)}
                </div>
                <p className="text-xs text-slate-600">{r.changeSummary?.headline}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {formatDate(r.createdAt, true)}
                  {r.sharedWithClient && ' • Shared with Client'}
                </p>
              </button>
            ))}
          </div>

          {activeReport && (
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#103D29]">{activeReport.title}</h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-sm text-slate-600">Overall Impact (Estimate):</span>
                    {severityBadge(activeReport.overallImpact)}
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                      {activeReport.analysisMode}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveReport({ sharedWithClient: !activeReport.sharedWithClient })}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                      activeReport.sharedWithClient
                        ? 'bg-[#EAF5DF] text-[#155B36] border-[#78B943]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {activeReport.sharedWithClient ? 'Shared with Client' : 'Share in Portal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportScopeChangePdf(project, activeReport)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-xs font-bold"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReport(activeReport.id)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-700 shrink-0 mt-0.5" />
                <p>{activeReport.analysisNotice}</p>
              </div>

              {/* 7 Impact Categories */}
              <div className="grid sm:grid-cols-2 gap-3.5">
                {(activeReport.impacts || []).map((imp, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/60 p-4 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#103D29]">{imp.category}</span>
                      {severityBadge(imp.severity)}
                    </div>
                    <p className="text-slate-700 leading-snug">{imp.explanation}</p>
                    {imp.evidence && (
                      <p className="text-xs text-slate-500"><strong>Evidence:</strong> {imp.evidence}</p>
                    )}
                    {imp.recommendedAction && (
                      <p className="text-xs text-[#155B36]"><strong>Action:</strong> {imp.recommendedAction}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Risks, Recommendations, Client Approval Items */}
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-red-50/50 border border-red-200 p-4 space-y-1.5">
                  <p className="font-bold text-red-900">Potential Risks</p>
                  <ul className="list-disc pl-4 space-y-1 text-red-950">
                    {(activeReport.risks || []).length ? activeReport.risks.map((x, i) => <li key={i}>{x}</li>) : <li>None flagged.</li>}
                  </ul>
                </div>
                <div className="rounded-xl bg-[#EAF5DF]/60 border border-[#78B943]/40 p-4 space-y-1.5">
                  <p className="font-bold text-[#103D29]">Recommended Actions</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#155B36]">
                    {(activeReport.recommendations || []).length ? activeReport.recommendations.map((x, i) => <li key={i}>{x}</li>) : <li>No extra actions.</li>}
                  </ul>
                </div>
              </div>

              {(activeReport.itemsRequiringApproval || []).length > 0 && (
                <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 text-sm space-y-1.5">
                  <p className="font-bold text-amber-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-amber-700" />
                    Items Requiring Client Approval ({activeReport.itemsRequiringApproval.length})
                  </p>
                  <ul className="list-disc pl-5 text-amber-900 space-y-0.5">
                    {activeReport.itemsRequiringApproval.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}

              {/* Editable Report Notes */}
              <div className="space-y-2">
                <label className="block text-sm font-bold text-[#103D29]">Editable Report Notes</label>
                <textarea
                  rows={3}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Add stakeholder notes, change-request justification, or budget notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#78B943]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingReport}
                    onClick={() => handleSaveReport()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    {savingReport ? 'Saving...' : 'Save Report Notes'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Chronological Scope Change History Table */}
      <section className="bg-white rounded-2xl border border-[#155B36]/10 shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="w-5 h-5 text-[#155B36]" />
          <h3 className="text-base font-bold text-[#103D29]">Chronological Scope Change History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F4] text-xs font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Revision</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Updated By</th>
                <th className="px-4 py-3 text-center">Added</th>
                <th className="px-4 py-3 text-center">Modified</th>
                <th className="px-4 py-3 text-center">Removed</th>
                <th className="px-5 py-3">Impact Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h._id} className="hover:bg-[#EAF5DF]/30">
                  <td className="px-5 py-3 font-bold text-[#103D29]">
                    v{h.versionNumber}
                    {h.isApprovedSnapshot && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#155B36] text-white text-xs">Approved</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(h.createdAt, true)}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {h.updatedBy}
                    {h.updatedByRole === 'client' && (
                      <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">Client</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-emerald-700">+{h.addedCount}</td>
                  <td className="px-4 py-3 text-center font-bold text-amber-700">~{h.modifiedCount}</td>
                  <td className="px-4 py-3 text-center font-bold text-red-700">−{h.removedCount}</td>
                  <td className="px-5 py-3">{severityBadge(h.impactLevel === 'None' ? 'Low' : h.impactLevel)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
