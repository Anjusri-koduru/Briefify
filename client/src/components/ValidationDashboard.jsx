import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  GitBranch,
  Gauge,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Quote,
  ArrowRight,
  History,
  Lightbulb,
} from 'lucide-react';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatters.js';

export default function ValidationDashboard({ project, onProjectRefresh }) {
  const toast = useToast();
  const [validation, setValidation] = useState(project.validation || null);
  const [history, setHistory] = useState(project.validationHistory || []);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState({});

  const loadValidation = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getValidation(project._id);
      setValidation(data.validation);
      setHistory(data.validationHistory || []);
    } catch {
      // fallback to prop data silently
    } finally {
      setLoading(false);
    }
  }, [project._id]);

  useEffect(() => {
    loadValidation();
  }, [loadValidation]);

  const handleRunValidation = async () => {
    setRunning(true);
    try {
      const data = await projectService.runValidation(project._id);
      setValidation(data.validation);
      setHistory(data.validationHistory || []);
      if (onProjectRefresh) await onProjectRefresh();
      toast.success(
        data.validation?.mode === 'gemini'
          ? 'Advanced validation completed with Google Gemini AI.'
          : 'Validation completed in conservative rule-based fallback mode.'
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleConflictUpdate = async (conflictId, nextStatus) => {
    try {
      const data = await projectService.updateConflictStatus(project._id, conflictId, {
        resolutionStatus: nextStatus,
        resolutionNote: resolutionNotes[conflictId] || '',
      });
      setValidation(data.validation);
      toast.success(`Conflict marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDependencyStatus = async (depId, status) => {
    try {
      const data = await projectService.updateDependencyStatus(project._id, depId, status);
      setValidation(data.validation);
      toast.success(`Dependency marked as ${status}.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const hasRun = validation && validation.mode && validation.mode !== 'none';
  const score = validation?.completenessScore || 0;
  const conflicts = validation?.conflicts || [];
  const unresolvedConflicts = conflicts.filter((c) => c.resolutionStatus === 'Unresolved');
  const dependencies = validation?.dependencies || [];
  const unresolvedDeps = dependencies.filter((d) => d.status === 'Unresolved');
  const categoryScores = validation?.categoryScores || [];
  const missingInfo = validation?.missingInfo || [];
  const recommendations = validation?.recommendations || [];

  const scoreColor =
    score >= 80 ? 'text-emerald-700' : score >= 50 ? 'text-amber-600' : 'text-red-600';
  const scoreBar =
    score >= 80 ? 'bg-emerald-600' : score >= 50 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
            <Gauge className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#103D29]">Advanced AI Requirement Validation</h2>
            <p className="text-sm text-slate-600">
              Detect contradicting requirements, trace dependencies, and inspect a transparent 0–100 completeness score.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRunValidation}
          disabled={running || loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-bold disabled:opacity-60 transition-colors"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {running ? 'Validating...' : hasRun ? 'Run Validation Again' : 'Run Advanced Validation'}
        </button>
      </div>

      {!hasRun ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#155B36]/25 p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-[#103D29]">Validation Not Run Yet</h3>
          <p className="text-[15px] text-slate-600 max-w-lg mx-auto">
            Run Advanced AI Requirement Validation to detect conflicts between requirements, identify dependencies, and calculate your transparent Project Completeness Score.
          </p>
          <button
            type="button"
            onClick={handleRunValidation}
            disabled={running}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-sm font-bold"
          >
            <Sparkles className="w-4 h-4" />
            Run Validation Now
          </button>
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Honest AI/Fallback Mode Notice */}
          {validation.notice && (
            <div
              className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-sm ${
                validation.mode === 'gemini'
                  ? 'bg-[#EAF5DF] border-[#78B943]/40 text-[#103D29]'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <Sparkles className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {validation.mode === 'gemini'
                    ? `Google Gemini AI Validation (${validation.model})`
                    : 'Conservative Rule-Based Validation Fallback'}
                </p>
                <p className="mt-0.5 opacity-90">{validation.notice}</p>
              </div>
            </div>
          )}

          {/* Top Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Completeness Score</p>
              <p className={`text-3xl font-extrabold mt-1 ${scoreColor}`}>
                {score}<span className="text-lg text-slate-400">/100</span>
              </p>
              <div className="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden">
                <div style={{ width: `${score}%` }} className={`h-full rounded-full transition-all ${scoreBar}`} />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-red-700">Conflicts Detected</p>
              <p className="text-3xl font-extrabold text-red-700 mt-1">{conflicts.length}</p>
              <p className="text-sm text-slate-600 mt-1">{unresolvedConflicts.length} unresolved</p>
            </div>

            <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Dependencies</p>
              <p className="text-3xl font-extrabold text-amber-700 mt-1">{dependencies.length}</p>
              <p className="text-sm text-slate-600 mt-1">{unresolvedDeps.length} awaiting review</p>
            </div>

            <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-[#155B36]">Missing Decisions</p>
              <p className="text-3xl font-extrabold text-[#103D29] mt-1">{missingInfo.length}</p>
              <p className="text-sm text-slate-600 mt-1">Last run {formatDate(validation.validatedAt)}</p>
            </div>
          </div>

          {/* Transparent Completeness Breakdown */}
          <section className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#103D29]">
                Project Completeness Score Breakdown (10 Categories × 10 Points)
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                Unspecified budget & timeline are never assumed confirmed
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-3.5">
              {categoryScores.map((cat) => (
                <div key={cat.key} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/60 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-[#103D29]">{cat.label}</span>
                    <span
                      className={`text-sm font-extrabold ${
                        cat.score >= 9 ? 'text-emerald-700' : cat.score >= 4 ? 'text-amber-700' : 'text-red-700'
                      }`}
                    >
                      {cat.score} / {cat.maxScore}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      style={{ width: `${(cat.score / cat.maxScore) * 100}%` }}
                      className={`h-full rounded-full ${
                        cat.score >= 9 ? 'bg-emerald-600' : cat.score >= 4 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                    />
                  </div>
                  <p className="text-sm text-slate-600 leading-snug">{cat.reason}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Conflicting Requirements Section */}
          <section className="bg-white rounded-2xl border border-red-200 p-6 shadow-soft space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              <h3 className="text-base font-bold text-[#103D29]">
                Conflicting Requirement Detection ({conflicts.length})
              </h3>
            </div>

            {conflicts.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                No direct contradictions detected between the currently documented requirements.
              </div>
            ) : (
              <div className="space-y-4">
                {conflicts.map((c) => {
                  const resolved = c.resolutionStatus === 'Resolved';
                  const sevCls =
                    c.severity === 'High'
                      ? 'bg-red-100 text-red-800 border-red-200'
                      : c.severity === 'Medium'
                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';
                  return (
                    <div
                      key={c.id}
                      className={`rounded-2xl border p-5 space-y-3 ${
                        resolved ? 'border-emerald-200 bg-emerald-50/30' : 'border-red-200 bg-red-50/25'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-base font-bold text-[#103D29]">{c.title}</h4>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${sevCls}`}>
                            {c.severity} Severity
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              resolved
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-red-700 border-red-300'
                            }`}
                          >
                            {c.resolutionStatus}
                          </span>
                        </div>
                      </div>

                      {c.relatedRequirements?.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-xs">
                          {c.relatedRequirements.map((r, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-[#103D29]">
                              {r}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-[15px] text-slate-700 leading-relaxed">{c.explanation}</p>

                      {c.sourceQuotes?.length > 0 && (
                        <div className="space-y-1.5">
                          {c.sourceQuotes.map((q, idx) => (
                            <p key={idx} className="text-sm italic bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2 text-slate-700">
                              <Quote className="w-4 h-4 text-[#155B36] shrink-0 mt-0.5" />
                              <span>“{q}”</span>
                            </p>
                          ))}
                        </div>
                      )}

                      {c.suggestedQuestion && (
                        <p className="text-sm bg-[#EAF5DF] text-[#103D29] rounded-lg px-3.5 py-2">
                          <strong>Suggested Clarification Question (AI Suggestion):</strong> {c.suggestedQuestion}
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <input
                          type="text"
                          value={resolutionNotes[c.id] ?? c.resolutionNote ?? ''}
                          onChange={(e) => setResolutionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                          placeholder="Add manual resolution note (e.g., confirmed with client)..."
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#78B943]"
                        />
                        <button
                          type="button"
                          onClick={() => handleConflictUpdate(c.id, resolved ? 'Unresolved' : 'Resolved')}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold shrink-0 ${
                            resolved
                              ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'bg-[#155B36] hover:bg-[#103D29] text-white'
                          }`}
                        >
                          {resolved ? 'Reopen Conflict' : 'Mark Resolved'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Dependencies Visual List */}
          <section className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-[#155B36]" />
                <h3 className="text-base font-bold text-[#103D29]">
                  Requirement Dependencies ({dependencies.length})
                </h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                AI-Generated Suggestions — Verify Before Planning
              </span>
            </div>

            {dependencies.length === 0 ? (
              <p className="text-sm text-slate-500">
                No explicit requirement dependencies identified from the current scope.
              </p>
            ) : (
              <div className="space-y-3">
                {dependencies.map((d) => (
                  <div key={d.id} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/60 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-[#103D29]">
                        <span className="px-3 py-1 rounded-lg bg-white border border-slate-200">{d.dependsOn}</span>
                        <ArrowRight className="w-4 h-4 text-[#78B943]" />
                        <span className="px-3 py-1 rounded-lg bg-[#EAF5DF] border border-[#78B943]/40 text-[#155B36]">{d.requirement}</span>
                      </div>
                      <select
                        value={d.status}
                        onChange={(e) => handleDependencyStatus(d.id, e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold outline-none"
                      >
                        <option value="Unresolved">Unresolved</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Dismissed">Dismissed</option>
                      </select>
                    </div>
                    <p className="text-sm text-slate-600">{d.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recommendations & Validation History */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-[#78B943]" />
                <h3 className="text-base font-bold text-[#103D29]">Recommended Actions</h3>
              </div>
              <ul className="space-y-2.5">
                {recommendations.map((r, i) => (
                  <li key={i} className="rounded-xl bg-[#EAF5DF]/60 border border-[#78B943]/30 px-4 py-3 text-sm text-[#103D29] flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#155B36] shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#155B36]" />
                <h3 className="text-base font-bold text-[#103D29]">Validation History</h3>
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-slate-500">No historical runs recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {history.map((h) => (
                    <li key={h.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-bold text-[#103D29]">
                          Score: {h.completenessScore}/100
                          <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {h.mode}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {h.conflictsCount} conflicts • {h.dependenciesCount} dependencies
                        </p>
                      </div>
                      <span className="text-xs text-slate-500 shrink-0">{formatDate(h.validatedAt, true)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
