import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Send,
  ShieldCheck,
  MessageSquareQuote,
  FileText,
  ListChecks,
  HelpCircle,
  GitCompare,
  Lock,
  Quote,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import LoadingState from '../components/LoadingState.jsx';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/formatters.js';

export default function ClientPortalPage() {
  const { token } = useParams();
  const toast = useToast();

  const [portal, setPortal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('requirements');

  const [clientName, setClientName] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [approvalComments, setApprovalComments] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await projectService.getClientPortal(token);
      setPortal(data);
      if (data.clientName && !clientName) setClientName(data.clientName);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const handleSubmitAnswer = async (question) => {
    const text = (answerDrafts[question.id] ?? '').trim();
    if (!text) {
      toast.error('Please enter your answer before submitting.');
      return;
    }
    setSubmittingId(question.id);
    try {
      const res = await projectService.submitClientAnswer(token, {
        questionId: question.id,
        answerText: text,
        comment: (commentDrafts[question.id] || '').trim(),
        clientName: clientName.trim(),
      });
      setPortal(res.portal);
      toast.success('Answer submitted! The project owner has been notified.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleApproval = async (reqItem, decision) => {
    const comment = (approvalComments[reqItem.id] || '').trim();
    if (decision === 'Changes Requested' && !comment) {
      toast.error('Please add a brief comment explaining what change is needed.');
      return;
    }
    setSubmittingId(reqItem.id);
    try {
      const updated = await projectService.submitRequirementApproval(token, reqItem.id, {
        status: decision,
        clientName: clientName.trim(),
        comment,
      });
      setPortal(updated);
      toast.success(`Requirement marked as ${decision}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F4] flex items-center justify-center p-6">
        <LoadingState message="Opening secure client review portal..." />
      </div>
    );
  }

  if (error || !portal) {
    return (
      <div className="min-h-screen bg-[#F5F6F4] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-red-200 p-8 text-center shadow-card space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#103D29]">Access Unavailable</h1>
          <p className="text-[15px] text-slate-600 leading-relaxed">
            {error || 'This client invitation link is invalid, expired, or has been revoked.'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#155B36] text-white text-sm font-semibold"
          >
            Go to Briefify AI Home
          </Link>
        </div>
      </div>
    );
  }

  const answerMap = new Map((portal.answers || []).map((a) => [a.questionId, a]));

  const portalTabs = [
    { id: 'requirements', label: 'Requirements & Approval', icon: ShieldCheck },
    { id: 'questions', label: 'Clarification Questions', icon: HelpCircle, count: (portal.questions || []).filter((q) => q.answerStatus === 'Pending').length },
    { id: 'brief', label: 'Project Brief', icon: FileText },
    { id: 'deliverables', label: 'Deliverables', icon: ListChecks },
    ...(portal.sharedScopeChangeReports?.length
      ? [{ id: 'scope', label: 'Scope Change Reports', icon: GitCompare, count: portal.sharedScopeChangeReports.length }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#103D29]">
      {/* Standalone Client Portal Header (no owner dashboard access!) */}
      <header className="bg-white border-b border-[#155B36]/15 sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Logo size="sm" />
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#EAF5DF] text-[#155B36] text-xs font-bold">
              Client Review Portal
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Lock className="w-4 h-4 text-[#155B36]" />
            <span className="hidden sm:inline">Scoped View • v{portal.currentVersion}</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Project Header Card */}
        <div className="bg-gradient-to-br from-[#103D29] via-[#155B36] to-[#103D29] text-white rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-sm font-semibold text-[#78B943]">{portal.category}</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{portal.projectName}</h1>
              {portal.description && (
                <p className="text-[15px] text-[#EAF5DF]/85 leading-relaxed">{portal.description}</p>
              )}
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-sm space-y-1">
              <p className="font-semibold text-[#EAF5DF]">Approval Progress</p>
              <p className="text-xl font-extrabold text-[#78B943]">
                {portal.approvalProgress.approved} / {portal.approvalProgress.total} Approved
              </p>
              {portal.expiresAt && (
                <p className="text-xs text-[#EAF5DF]/70">Link expires {formatDate(portal.expiresAt)}</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#78B943] mb-1 inline-flex items-center gap-1.5">
              <MessageSquareQuote className="w-4 h-4" /> Original Client Request
            </p>
            <p className="text-[15px] text-[#EAF5DF] whitespace-pre-wrap leading-relaxed">
              {portal.originalRequest}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label htmlFor="portal-client-name" className="text-sm font-semibold text-[#EAF5DF]">
              Reviewing as:
            </label>
            <input
              id="portal-client-name"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Enter your name or role"
              className="px-3.5 py-1.5 rounded-xl bg-white text-[#103D29] text-sm font-medium outline-none w-64 max-w-full"
            />
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-1.5 shadow-soft flex overflow-x-auto gap-1">
          {portalTabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                activeTab === id
                  ? 'bg-[#103D29] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-[#EAF5DF] hover:text-[#155B36]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {count > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-xs font-bold bg-[#78B943] text-[#103D29]">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Requirements & Approval Tab */}
        {activeTab === 'requirements' && (
          <div className="space-y-6">
            <section className="bg-white rounded-2xl border border-emerald-200 p-6 shadow-soft space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-emerald-950 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Confirmed Requirements — Explicit Approval ({portal.confirmed.length})
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Review each confirmed requirement below. Requirements remain <strong>Pending Approval</strong> until you explicitly approve them or request changes.
              </p>

              <div className="space-y-4">
                {portal.confirmed.map((req) => {
                  const app = req.clientApproval || { status: 'Pending Approval' };
                  const statusCls =
                    app.status === 'Approved'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : app.status === 'Changes Requested'
                        ? 'bg-red-100 text-red-900 border-red-300'
                        : 'bg-amber-100 text-amber-900 border-amber-300';
                  return (
                    <div key={req.id} className="rounded-2xl border border-emerald-200/90 bg-emerald-50/30 p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#103D29]">{req.title}</h3>
                          <p className="text-sm text-slate-700 mt-1">{req.description}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusCls}`}>
                          {app.status}
                        </span>
                      </div>

                      {req.sourceQuote && (
                        <p className="text-sm italic text-emerald-900 bg-white border border-emerald-200 rounded-xl px-3.5 py-2 flex items-start gap-2">
                          <Quote className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>“{req.sourceQuote}”</span>
                        </p>
                      )}

                      {app.decidedAt && (
                        <p className="text-xs text-slate-600">
                          Last decision by <strong>{app.clientName || 'Client'}</strong> on {formatDate(app.decidedAt, true)}
                          {app.comment ? ` — “${app.comment}”` : ''}
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <input
                          type="text"
                          value={approvalComments[req.id] || ''}
                          onChange={(e) => setApprovalComments((prev) => ({ ...prev, [req.id]: e.target.value }))}
                          placeholder="Add approval comment (required when requesting changes)..."
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#78B943]"
                        />
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={submittingId === req.id}
                            onClick={() => handleApproval(req, 'Approved')}
                            className="px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={submittingId === req.id}
                            onClick={() => handleApproval(req, 'Changes Requested')}
                            className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold disabled:opacity-60"
                          >
                            Request Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Unclear & Missing (Read-only overview) */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-soft space-y-3">
                <h3 className="text-base font-bold text-amber-950 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  Unclear Requirements ({portal.unclear.length})
                </h3>
                {portal.unclear.length === 0 ? (
                  <p className="text-sm text-slate-500">No unclear items flagged.</p>
                ) : (
                  <div className="space-y-2.5">
                    {portal.unclear.map((u) => (
                      <div key={u.id} className="rounded-xl bg-amber-50/50 border border-amber-200/80 p-3.5 text-sm">
                        <p className="font-bold text-[#103D29]">{u.title}</p>
                        <p className="text-slate-700 mt-1">{u.whyUnclear}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-red-200 p-6 shadow-soft space-y-3">
                <h3 className="text-base font-bold text-red-950 flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-600" />
                  Missing Information ({portal.missing.length})
                </h3>
                {portal.missing.length === 0 ? (
                  <p className="text-sm text-slate-500">No missing items flagged.</p>
                ) : (
                  <div className="space-y-2.5">
                    {portal.missing.map((m) => (
                      <div key={m.id} className="rounded-xl bg-red-50/40 border border-red-200/80 p-3.5 text-sm">
                        <p className="font-bold text-[#103D29]">{m.field}</p>
                        <p className="text-slate-700 mt-1">{m.whyItMatters}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Clarification Questions Tab */}
        {activeTab === 'questions' && (
          <div className="space-y-4">
            {(portal.questions || []).length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center text-slate-500">
                No clarification questions right now.
              </div>
            ) : (
              portal.questions.map((q) => {
                const existing = answerMap.get(q.id);
                return (
                  <div key={q.id} className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAF5DF] text-[#155B36]">
                        {q.priority} Priority
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold border border-slate-200 bg-[#F5F6F4] text-slate-700">
                        {q.answerStatus}
                      </span>
                    </div>
                    <p className="text-base font-bold text-[#103D29]">{q.questionText}</p>
                    {q.reasonForAsking && (
                      <p className="text-sm text-slate-600">{q.reasonForAsking}</p>
                    )}

                    {existing && (
                      <div className="rounded-xl bg-[#EAF5DF]/70 border border-[#78B943]/40 p-3.5 text-sm space-y-1">
                        <p className="font-semibold text-[#155B36]">
                          Previous response ({existing.submittedBy || 'Client'}) • {formatDate(existing.answeredAt, true)}
                        </p>
                        <p className="text-[#103D29]">{existing.answerText}</p>
                        {existing.comment && <p className="text-slate-600 italic">Comment: {existing.comment}</p>}
                      </div>
                    )}

                    <textarea
                      rows={3}
                      value={answerDrafts[q.id] ?? existing?.answerText ?? ''}
                      onChange={(e) => setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Write your clear answer here..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
                    />
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={commentDrafts[q.id] ?? existing?.comment ?? ''}
                        onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Optional comment or clarification note..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-[#78B943]"
                      />
                      <button
                        type="button"
                        disabled={submittingId === q.id}
                        onClick={() => handleSubmitAnswer(q)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
                      >
                        <Send className="w-4 h-4" />
                        {existing ? 'Update Answer' : 'Submit Answer'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Brief Tab */}
        {activeTab === 'brief' && (
          <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 sm:p-8 shadow-soft space-y-5">
            <h2 className="text-2xl font-extrabold text-[#103D29]">{portal.brief.title}</h2>
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#155B36]">Overview</h3>
              <p className="text-[15px] text-slate-700 leading-relaxed">{portal.brief.overview || 'To Be Confirmed'}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#155B36]">Objectives</h3>
              <p className="text-[15px] text-slate-700 leading-relaxed">{portal.brief.objectives || 'To Be Confirmed'}</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#155B36]">Functional Requirements</h3>
              <ul className="list-disc pl-5 space-y-1 text-[15px] text-slate-700">
                {(portal.brief.functionalRequirements || []).map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#155B36]">Timeline & Constraints</h3>
              <p className="text-[15px] text-slate-700 whitespace-pre-wrap">{portal.brief.timelineAndConstraints || 'To Be Confirmed'}</p>
            </div>
          </div>
        )}

        {/* Deliverables Tab */}
        {activeTab === 'deliverables' && (
          <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
            <h2 className="text-lg font-bold text-[#103D29]">Deliverables Checklist</h2>
            {(portal.deliverables || []).length === 0 ? (
              <p className="text-sm text-slate-500">Deliverables are To Be Confirmed.</p>
            ) : (
              portal.deliverables.map((d) => (
                <div key={d.id} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/50 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-bold text-[#103D29]">{d.title}</p>
                    {d.description && <p className="text-sm text-slate-600">{d.description}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EAF5DF] text-[#155B36]">{d.classification}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white border border-slate-200">{d.completionStatus}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Shared Scope Change Reports Tab */}
        {activeTab === 'scope' && (
          <div className="space-y-4">
            {(portal.sharedScopeChangeReports || []).map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#103D29]">{r.title}</h3>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EAF5DF] text-[#155B36]">
                    Overall Impact (Estimate): {r.overallImpact}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{r.changeSummary?.headline}</p>
                <p className="text-xs italic text-slate-500">{r.analysisNotice}</p>
                {r.itemsRequiringApproval?.length > 0 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm space-y-1">
                    <p className="font-bold text-amber-950">Items Requiring Client Approval:</p>
                    <ul className="list-disc pl-5 text-amber-900">
                      {r.itemsRequiringApproval.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
