import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, X, CheckCircle2 } from 'lucide-react';

export default function FinalReviewModal({ open, project, onClose, onApprove, loading }) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [note, setNote] = useState('');

  if (!open || !project) return null;

  const confirmedCount = (project.analysis?.confirmed || []).length;
  const unclearCount = (project.analysis?.unclear || []).length;
  const missingCount = (project.analysis?.missing || []).length;
  const pendingQuestions = (project.questions || []).filter((q) => q.answerStatus === 'Pending').length;
  const confirmedDeliverables = (project.deliverables || []).filter((d) => d.classification === 'Confirmed');
  const completedDeliverables = confirmedDeliverables.filter((d) => d.completionStatus === 'Completed').length;
  const hasUnresolved = unclearCount > 0 || missingCount > 0 || pendingQuestions > 0;

  const canApprove = !hasUnresolved || acknowledged;

  const handleConfirm = async () => {
    if (!canApprove) return;
    await onApprove({ unresolvedAcknowledged: acknowledged, note: note.trim() });
    setAcknowledged(false);
    setNote('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#103D29]/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-card border border-slate-100 overflow-hidden animate-slide-up">
        <div className="px-6 py-4 bg-[#103D29] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#78B943]" />
            <h3 className="text-base font-bold">Final Human Review & Approval</h3>
          </div>
          <button type="button" onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-xl font-extrabold text-emerald-700">{confirmedCount}</p>
              <p className="text-[11px] font-semibold text-emerald-900">Confirmed</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="text-xl font-extrabold text-amber-700">{unclearCount}</p>
              <p className="text-[11px] font-semibold text-amber-900">Unclear</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200 p-3">
              <p className="text-xl font-extrabold text-red-700">{missingCount}</p>
              <p className="text-[11px] font-semibold text-red-900">Missing</p>
            </div>
            <div className="rounded-xl bg-[#F5F6F4] border border-slate-200 p-3">
              <p className="text-xl font-extrabold text-[#103D29]">
                {completedDeliverables}/{confirmedDeliverables.length}
              </p>
              <p className="text-[11px] font-semibold text-slate-700">Deliverables</p>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-950">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Important Approval Safeguard</p>
              <p className="leading-relaxed">
                Approving this brief saves an immutable approved snapshot in Revision History. It does <strong>NOT</strong> convert any Unclear or Missing requirement into Confirmed. Pending questions: <strong>{pendingQuestions}</strong>.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#103D29] mb-1">
              Approval Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Reviewed with client on kickoff call"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
            />
          </div>

          {hasUnresolved && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#155B36]/20 bg-[#EAF5DF]/60 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-[#155B36] focus:ring-[#78B943]"
              />
              <span className="text-sm font-medium text-[#103D29] leading-relaxed">
                I acknowledge that {unclearCount} unclear item(s), {missingCount} missing item(s), and {pendingQuestions} pending question(s) remain unresolved and will stay marked as such in the approved brief.
              </span>
            </label>
          )}
        </div>

        <div className="px-6 py-4 bg-[#F5F6F4] border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-[15px] font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canApprove || loading}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-semibold disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4 text-[#78B943]" />
            {loading ? 'Approving...' : 'Approve Brief'}
          </button>
        </div>
      </div>
    </div>
  );
}
