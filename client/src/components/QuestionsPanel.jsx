import React, { useState } from 'react';
import {
  Plus,
  Copy,
  CheckCircle2,
  Pencil,
  Trash2,
  X,
  Check,
  HelpCircle,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { copyTextToClipboard } from '../utils/formatters.js';
import { useToast } from '../context/ToastContext.jsx';

export default function QuestionsPanel({
  questions = [],
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}) {
  const toast = useToast();
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [newQ, setNewQ] = useState({
    questionText: '',
    relatedRequirement: '',
    reasonForAsking: '',
    priority: 'High',
  });
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [busy, setBusy] = useState(false);

  const filtered =
    priorityFilter === 'All'
      ? questions
      : questions.filter((q) => q.priority === priorityFilter);

  const handleCopyOne = async (text) => {
    await copyTextToClipboard(text);
    toast.success('Question copied to clipboard.');
  };

  const handleCopyAll = async () => {
    if (questions.length === 0) return;
    const grouped = ['High', 'Medium', 'Low']
      .map((p) => {
        const list = questions.filter((q) => q.priority === p);
        if (!list.length) return '';
        return `${p.toUpperCase()} PRIORITY:\n${list.map((q, i) => `${i + 1}. ${q.questionText}`).join('\n')}`;
      })
      .filter(Boolean)
      .join('\n\n');
    await copyTextToClipboard(grouped);
    toast.success(`Copied all ${questions.length} clarification questions.`);
  };

  const submitNew = async (e) => {
    e.preventDefault();
    if (!newQ.questionText.trim()) return;
    setBusy(true);
    try {
      await onAddQuestion(newQ);
      setNewQ({ questionText: '', relatedRequirement: '', reasonForAsking: '', priority: 'High' });
      setShowAdd(false);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (q) => {
    setEditingId(q.id);
    setEditDraft({
      questionText: q.questionText,
      relatedRequirement: q.relatedRequirement || '',
      reasonForAsking: q.reasonForAsking || '',
      priority: q.priority || 'Medium',
    });
  };

  const commitEdit = async (questionId) => {
    if (!editDraft.questionText.trim()) return;
    setBusy(true);
    try {
      await onUpdateQuestion(questionId, editDraft);
      setEditingId(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-4 sm:p-5 shadow-soft flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'High', 'Medium', 'Low'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                priorityFilter === p
                  ? 'bg-[#103D29] text-white border-[#103D29]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-[#EAF5DF]'
              }`}
            >
              {p} {p === 'All' ? `(${questions.length})` : `(${questions.filter((q) => q.priority === p).length})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={!questions.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36] disabled:opacity-50"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy All Questions
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Question
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={submitNew}
          className="bg-white rounded-2xl border-2 border-[#78B943] p-5 shadow-card space-y-3 animate-slide-up"
        >
          <h4 className="text-[15px] font-bold text-[#103D29]">Add Custom Clarification Question</h4>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Question Text *</label>
            <textarea
              rows={2}
              required
              value={newQ.questionText}
              onChange={(e) => setNewQ({ ...newQ, questionText: e.target.value })}
              placeholder="e.g., Will customers need to save shipping addresses?"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] focus:border-[#78B943] outline-none"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Related Requirement</label>
              <input
                type="text"
                value={newQ.relatedRequirement}
                onChange={(e) => setNewQ({ ...newQ, relatedRequirement: e.target.value })}
                placeholder="e.g., Checkout flow"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Reason for Asking</label>
              <input
                type="text"
                value={newQ.reasonForAsking}
                onChange={(e) => setNewQ({ ...newQ, reasonForAsking: e.target.value })}
                placeholder="Why this impacts scope"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Priority</label>
              <select
                value={newQ.priority}
                onChange={(e) => setNewQ({ ...newQ, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] bg-white outline-none focus:border-[#78B943]"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-[#155B36] text-white text-sm font-semibold disabled:opacity-60"
            >
              {busy ? 'Adding...' : 'Add Question'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <HelpCircle className="w-9 h-9 text-[#155B36]/40 mx-auto mb-2" />
          <p className="text-[15px] font-semibold text-[#103D29]">No questions match this filter</p>
          <p className="text-sm text-slate-500 mt-1">
            Run requirement analysis or add a custom question above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => (
            <div
              key={q.id}
              className="bg-white rounded-2xl border border-[#155B36]/10 p-4 sm:p-5 shadow-soft"
            >
              {editingId === q.id ? (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={editDraft.questionText}
                    onChange={(e) => setEditDraft({ ...editDraft, questionText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
                  />
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={editDraft.relatedRequirement}
                      onChange={(e) => setEditDraft({ ...editDraft, relatedRequirement: e.target.value })}
                      placeholder="Related item"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                    />
                    <input
                      type="text"
                      value={editDraft.reasonForAsking}
                      onChange={(e) => setEditDraft({ ...editDraft, reasonForAsking: e.target.value })}
                      placeholder="Reason"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                    />
                    <select
                      value={editDraft.priority}
                      onChange={(e) => setEditDraft({ ...editDraft, priority: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm font-semibold"
                    >
                      <X className="w-3.5 h-3.5 inline mr-1" /> Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => commitEdit(q.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#155B36] text-white text-sm font-semibold"
                    >
                      <Check className="w-3.5 h-3.5 inline mr-1" /> Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={q.priority} variant="priority" />
                      <StatusBadge status={q.answerStatus} variant="requirement" />
                      {q.relatedRequirement && (
                        <span className="text-sm font-medium text-[#155B36] bg-[#EAF5DF] px-2 py-0.5 rounded-md">
                          Related: {q.relatedRequirement}
                        </span>
                      )}
                      {q.isCustom && (
                        <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          Custom
                        </span>
                      )}
                    </div>
                    <p className="text-[15px] font-bold text-[#103D29]">{q.questionText}</p>
                    {q.reasonForAsking && (
                      <p className="text-sm text-slate-600">Reason: {q.reasonForAsking}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQuestion(q.id, {
                          answerStatus: q.answerStatus === 'Answered' ? 'Pending' : 'Answered',
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                        q.answerStatus !== 'Pending'
                          ? 'bg-[#EAF5DF] text-[#155B36] border-[#78B943]/40'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-[#EAF5DF]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {q.answerStatus !== 'Pending' ? 'Answered' : 'Mark Answered'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyOne(q.questionText)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-[#EAF5DF] hover:text-[#155B36]"
                      title="Copy question"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(q)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-[#EAF5DF] hover:text-[#155B36]"
                      title="Edit question"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
