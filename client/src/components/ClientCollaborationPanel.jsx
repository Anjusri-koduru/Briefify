import React, { useState, useEffect, useCallback } from 'react';
import {
  Share2,
  Copy,
  Link2,
  ShieldOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Bell,
  History,
  MessageSquareText,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatRelativeTime, copyTextToClipboard } from '../utils/formatters.js';
import ConfirmModal from './ConfirmModal.jsx';

export default function ClientCollaborationPanel({ project, onProjectRefresh }) {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [clientLabel, setClientLabel] = useState(project?.clientName || '');
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [newlyGeneratedUrl, setNewlyGeneratedUrl] = useState('');
  const [revokeOpen, setRevokeOpen] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.getShareSettings(project._id);
      setSettings(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [project._id, toast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleGenerateLink = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await projectService.createShareLink(project._id, {
        clientLabel: clientLabel.trim(),
        expiresInDays: Number(expiresInDays) || 7,
      });
      const fullUrl = `${window.location.origin}${data.sharePath}`;
      setNewlyGeneratedUrl(fullUrl);
      toast.success('Secure client invitation link created!');
      await loadSettings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = async (url) => {
    await copyTextToClipboard(url);
    toast.success('Invitation link copied to clipboard.');
  };

  const handleRevoke = async () => {
    setBusy(true);
    try {
      await projectService.revokeShareLink(project._id);
      setNewlyGeneratedUrl('');
      setRevokeOpen(false);
      toast.success('Shared client access revoked immediately.');
      await loadSettings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await projectService.markNotificationsRead(project._id);
      await loadSettings();
      if (onProjectRefresh) await onProjectRefresh();
      toast.success('Notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReviewAnswer = async (answerId) => {
    try {
      await projectService.reviewClientAnswer(project._id, answerId);
      toast.success('Client answer marked as reviewed.');
      if (onProjectRefresh) await onProjectRefresh();
      await loadSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const share = settings?.shareAccess || {};
  const progress = settings?.approvalProgress || { total: 0, approved: 0, changesRequested: 0, pending: 0 };
  const notifications = settings?.notifications || [];
  const unread = settings?.unreadNotifications || 0;
  const confirmedReqs = project.analysis?.confirmed || [];
  const clientAnswers = (project.answers || []).filter((a) => a.source === 'client');
  const progressPct = progress.total ? Math.round((progress.approved / progress.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Secure Project Sharing Card */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#103D29]">Secure Client Sharing</h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Generate a time-limited invitation link so your client can review, answer questions, and approve requirements without accessing your private dashboard.
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-sm font-semibold border ${
              share.enabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : share.expired
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {share.enabled ? 'Link Active' : share.expired ? 'Link Expired' : share.revokedAt ? 'Access Revoked' : 'Not Shared'}
          </span>
        </div>

        <form onSubmit={handleGenerateLink} className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-sm font-semibold text-[#103D29] mb-1.5">
              Client Name / Identifier
            </label>
            <input
              type="text"
              value={clientLabel}
              onChange={(e) => setClientLabel(e.target.value)}
              placeholder="e.g., Retail Client Team"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] outline-none text-[15px]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-sm font-semibold text-[#103D29] mb-1.5">
              Expires In
            </label>
            <select
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-[#78B943] outline-none text-[15px]"
            >
              <option value={1}>1 Day</option>
              <option value={3}>3 Days</option>
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
            </select>
          </div>
          <div className="sm:col-span-4 flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60 transition-colors"
            >
              {share.enabled ? <RefreshCw className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
              {share.enabled ? 'Rotate Link' : 'Create Invite Link'}
            </button>
            {share.enabled && (
              <button
                type="button"
                onClick={() => setRevokeOpen(true)}
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold"
                title="Revoke shared access"
              >
                <ShieldOff className="w-4 h-4" />
                Revoke
              </button>
            )}
          </div>
        </form>

        {newlyGeneratedUrl && (
          <div className="rounded-xl border-2 border-[#78B943] bg-[#EAF5DF] p-4 space-y-2 animate-slide-up">
            <p className="text-sm font-bold text-[#103D29]">
              Copy your unique client portal link now (stored securely as a hash — it will not be shown again):
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={newlyGeneratedUrl}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-white border border-[#78B943]/40 text-sm font-mono text-[#103D29]"
              />
              <button
                type="button"
                onClick={() => handleCopyLink(newlyGeneratedUrl)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#103D29] text-white text-sm font-semibold"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
              <a
                href={newlyGeneratedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#155B36]/25 text-[#155B36] text-sm font-semibold"
              >
                <ExternalLink className="w-4 h-4" />
                Preview Portal
              </a>
            </div>
          </div>
        )}

        {!loading && share.tokenPreview && (
          <div className="text-sm text-slate-600 flex flex-wrap gap-x-6 gap-y-1 pt-2 border-t border-slate-100">
            <span>Token Mask: <strong className="font-mono text-[#103D29]">{share.tokenPreview}</strong></span>
            {share.clientLabel && <span>Client: <strong className="text-[#103D29]">{share.clientLabel}</strong></span>}
            {share.expiresAt && <span>Expires: <strong className="text-[#103D29]">{formatDate(share.expiresAt, true)}</strong></span>}
          </div>
        )}
      </div>

      {/* Approval Progress Overview */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#103D29]">Client Requirement Approval Progress</h3>
            <span className="text-sm font-extrabold text-[#155B36]">{progressPct}% Approved</span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-2xl font-extrabold text-emerald-700">{progress.approved}</p>
              <p className="text-sm font-semibold text-emerald-900">Approved</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="text-2xl font-extrabold text-amber-700">{progress.pending}</p>
              <p className="text-sm font-semibold text-amber-900">Pending</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200 p-3">
              <p className="text-2xl font-extrabold text-red-700">{progress.changesRequested}</p>
              <p className="text-sm font-semibold text-red-900">Changes Req.</p>
            </div>
          </div>

          <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
            {progress.total > 0 && (
              <>
                <div style={{ width: `${(progress.approved / progress.total) * 100}%` }} className="bg-emerald-600 transition-all" />
                <div style={{ width: `${(progress.changesRequested / progress.total) * 100}%` }} className="bg-red-500 transition-all" />
              </>
            )}
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {confirmedReqs.length === 0 ? (
              <p className="text-sm text-slate-500">No confirmed requirements yet to request client approval on.</p>
            ) : (
              confirmedReqs.map((req) => {
                const app = req.clientApproval || { status: 'Pending Approval' };
                const badgeCls =
                  app.status === 'Approved'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : app.status === 'Changes Requested'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200';
                return (
                  <div key={req.id} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/60 p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[15px] font-bold text-[#103D29]">{req.title}</p>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeCls}`}>
                        {app.status === 'Approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : app.status === 'Changes Requested' ? (
                          <AlertCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {app.status}
                      </span>
                    </div>
                    {app.clientName && (
                      <p className="text-sm text-slate-600">
                        By <strong>{app.clientName}</strong>
                        {app.decidedAt ? ` on ${formatDate(app.decidedAt, true)}` : ''}
                      </p>
                    )}
                    {app.comment && (
                      <p className="text-sm italic text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                        “{app.comment}”
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Notifications Feed */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#155B36]" />
              <h3 className="text-base font-bold text-[#103D29]">
                Notifications {unread > 0 && <span className="ml-1 px-2 py-0.5 rounded-full bg-[#78B943] text-[#103D29] text-xs font-bold">{unread}</span>}
              </h3>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkNotificationsRead}
                className="text-sm font-semibold text-[#155B36] hover:text-[#78B943]"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500">
                When your client submits answers or requirement approvals, notifications appear here.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    n.read ? 'bg-[#F5F6F4] border-slate-200 text-slate-600' : 'bg-[#EAF5DF] border-[#78B943]/40 text-[#103D29]'
                  }`}
                >
                  <p className="font-medium leading-snug">{n.message}</p>
                  <p className="text-xs text-slate-500 mt-1">{formatRelativeTime(n.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Client Clarification Responses Awaiting Review */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquareText className="w-5 h-5 text-[#155B36]" />
          <h3 className="text-base font-bold text-[#103D29]">
            Client Clarification Responses ({clientAnswers.length})
          </h3>
        </div>

        {clientAnswers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No responses submitted through the Client Collaboration Portal yet.
          </p>
        ) : (
          <div className="space-y-3">
            {clientAnswers.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/50 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[15px] font-bold text-[#103D29]">{a.questionText}</p>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        a.reviewStatus === 'Reviewed'
                          ? 'bg-[#EAF5DF] text-[#155B36] border-[#78B943]/40'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {a.reviewStatus === 'Reviewed' ? 'Reviewed' : 'Answered — Needs Review'}
                    </span>
                    {a.reviewStatus !== 'Reviewed' && (
                      <button
                        type="button"
                        onClick={() => handleReviewAnswer(a.id)}
                        className="px-3 py-1 rounded-lg bg-[#155B36] hover:bg-[#103D29] text-white text-xs font-semibold"
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[15px] text-slate-800 bg-white rounded-lg border border-slate-200 p-3">
                  {a.answerText}
                </p>
                {a.comment && (
                  <p className="text-sm text-slate-600 italic">Note: {a.comment}</p>
                )}
                <p className="text-xs text-slate-500">
                  Submitted by {a.submittedBy || 'Client'} • {formatDate(a.answeredAt, true)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit History */}
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 shadow-soft space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#155B36]" />
          <h3 className="text-base font-bold text-[#103D29]">Collaboration Audit History</h3>
        </div>
        {(share.auditLog || []).length === 0 ? (
          <p className="text-sm text-slate-500">No collaboration events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {share.auditLog.map((entry, idx) => (
              <li key={entry.id || idx} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold text-[#103D29]">{entry.actor}</span>{' '}
                  <span className="text-slate-600">{entry.detail}</span>
                </div>
                <span className="text-xs text-slate-500">{formatDate(entry.createdAt, true)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmModal
        open={revokeOpen}
        title="Revoke Client Access"
        message="This immediately disables the active invitation link. Your client will no longer be able to view or respond to this project until you create a new link."
        confirmLabel="Revoke Access"
        danger
        loading={busy}
        onConfirm={handleRevoke}
        onCancel={() => setRevokeOpen(false)}
      />
    </div>
  );
}
