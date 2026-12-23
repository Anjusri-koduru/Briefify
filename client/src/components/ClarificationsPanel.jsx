import React, { useState } from 'react';
import { Save, CheckCircle2, MessageSquareText, Info } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils/formatters.js';

export default function ClarificationsPanel({
  questions = [],
  answers = [],
  onSaveAnswer,
  onUpdateAnswer,
}) {
  const [drafts, setDrafts] = useState({});
  const [reclassifyFlags, setReclassifyFlags] = useState({});
  const [savingId, setSavingId] = useState(null);

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const getDraftValue = (qId, existing) =>
    drafts[qId] !== undefined ? drafts[qId] : existing?.answerText || '';

  const handleSave = async (question, existing, resolveNow = false) => {
    const text = getDraftValue(question.id, existing);
    if (!text.trim()) return;
    setSavingId(question.id);
    try {
      const reclassify = Boolean(reclassifyFlags[question.id]);
      if (existing) {
        await onUpdateAnswer(existing.id, {
          answerText: text,
          resolved: resolveNow ? true : existing.resolved,
          reclassifyToConfirmed: reclassify,
        });
      } else {
        await onSaveAnswer({
          questionId: question.id,
          answerText: text,
          resolved: resolveNow,
          reclassifyToConfirmed: reclassify,
        });
      }
      setReclassifyFlags((prev) => ({ ...prev, [question.id]: false }));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#EAF5DF] border border-[#78B943]/40 px-4 py-3 flex items-start gap-3 text-[15px] text-[#103D29]">
        <Info className="w-5 h-5 text-[#155B36] shrink-0 mt-0.5" />
        <p>
          Client answers are preserved verbatim as <strong>new evidence</strong>. Your original client request is never altered. Only check “Reclassify to Confirmed” when the client’s answer provides sufficient clarity.
        </p>
      </div>

      {questions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <MessageSquareText className="w-9 h-9 text-[#155B36]/40 mx-auto mb-2" />
          <p className="text-[15px] font-semibold text-[#103D29]">No clarification questions available yet</p>
          <p className="text-sm text-slate-500 mt-1">
            Generate analysis or add questions in the Questions tab to begin collecting client answers.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const existing = answerMap.get(q.id);
            const value = getDraftValue(q.id, existing);
            const canReclassify =
              q.relatedRequirementId && (q.relatedStatus === 'Unclear' || q.relatedStatus === 'Missing');

            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={q.priority} variant="priority" />
                    <StatusBadge status={q.answerStatus} variant="requirement" />
                    {q.relatedRequirement && (
                      <span className="text-sm font-medium text-[#155B36] bg-[#EAF5DF] px-2 py-0.5 rounded-md">
                        {q.relatedRequirement}
                      </span>
                    )}
                  </div>
                  {existing && (
                    <span className="text-[11px] text-slate-500">
                      Saved {formatDate(existing.answeredAt, true)}
                    </span>
                  )}
                </div>

                <p className="text-[15px] font-bold text-[#103D29]">{q.questionText}</p>

                <textarea
                  rows={3}
                  value={value}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Record the client’s exact answer here..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    {canReclassify ? (
                      <label className="inline-flex items-center gap-2 text-sm font-medium text-[#155B36] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(reclassifyFlags[q.id])}
                          onChange={(e) =>
                            setReclassifyFlags((prev) => ({ ...prev, [q.id]: e.target.checked }))
                          }
                          className="rounded border-slate-300 text-[#155B36] focus:ring-[#78B943]"
                        />
                        Answer is clear — reclassify “{q.relatedRequirement}” from {q.relatedStatus} to Confirmed
                      </label>
                    ) : existing?.updatedStatus === 'Confirmed' ? (
                      <span className="text-sm font-semibold text-emerald-700">
                        ✓ Requirement reclassified to Confirmed using this answer
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">Answer saved as linked clarification evidence</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!value.trim() || savingId === q.id}
                      onClick={() => handleSave(q, existing, false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#155B36]/20 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36] disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {existing ? 'Update Answer' : 'Save Answer'}
                    </button>
                    <button
                      type="button"
                      disabled={!value.trim() || savingId === q.id}
                      onClick={() => handleSave(q, existing, true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {existing?.resolved ? 'Resolved' : 'Save & Resolve'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
