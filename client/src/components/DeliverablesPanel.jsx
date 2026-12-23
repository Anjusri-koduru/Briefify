import React, { useState } from 'react';
import { Plus, Trash2, CheckSquare, Square, Quote, ListChecks, Pencil, Check, X } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

export default function DeliverablesPanel({ deliverables = [], onSaveDeliverables, saving }) {
  const [newItem, setNewItem] = useState({
    title: '',
    description: '',
    sourceEvidence: '',
    classification: 'Confirmed',
  });
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const confirmed = deliverables.filter((d) => d.classification === 'Confirmed');
  const tbc = deliverables.filter((d) => d.classification === 'To Be Confirmed');
  const suggested = deliverables.filter((d) => d.classification === 'Suggested');

  const toggleStatus = async (id) => {
    const next = deliverables.map((d) =>
      d.id === id
        ? { ...d, completionStatus: d.completionStatus === 'Completed' ? 'Pending' : 'Completed' }
        : d
    );
    await onSaveDeliverables(next);
  };

  const handleDelete = async (id) => {
    await onSaveDeliverables(deliverables.filter((d) => d.id !== id));
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newItem.title.trim()) return;
    const item = {
      id: `dlv_${Date.now().toString(36)}`,
      title: newItem.title.trim(),
      description: newItem.description.trim(),
      sourceEvidence: newItem.sourceEvidence.trim(),
      classification: newItem.classification,
      completionStatus: 'Pending',
      isCustom: true,
    };
    await onSaveDeliverables([...deliverables, item]);
    setNewItem({ title: '', description: '', sourceEvidence: '', classification: 'Confirmed' });
    setShowAdd(false);
  };

  const startEdit = (d) => {
    setEditingId(d.id);
    setEditDraft({ title: d.title, description: d.description, sourceEvidence: d.sourceEvidence });
  };

  const commitEdit = async (id) => {
    if (!editDraft.title.trim()) return;
    const next = deliverables.map((d) => (d.id === id ? { ...d, ...editDraft } : d));
    await onSaveDeliverables(next);
    setEditingId(null);
  };

  const renderRow = (d) => (
    <div key={d.id} className="rounded-xl border border-slate-200 bg-[#F5F6F4]/50 p-4">
      {editingId === d.id ? (
        <div className="space-y-2">
          <input
            type="text"
            value={editDraft.title}
            onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-[15px] bg-white"
          />
          <input
            type="text"
            value={editDraft.description}
            onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
            placeholder="Description"
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingId(null)} className="px-2.5 py-1 text-sm rounded-lg border bg-white">
              <X className="w-3.5 h-3.5 inline" /> Cancel
            </button>
            <button type="button" onClick={() => commitEdit(d.id)} className="px-2.5 py-1 text-sm rounded-lg bg-[#155B36] text-white">
              <Check className="w-3.5 h-3.5 inline" /> Save
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => toggleStatus(d.id)}
              className="mt-0.5 text-[#155B36] hover:text-[#78B943] shrink-0"
              title="Toggle completion"
            >
              {d.completionStatus === 'Completed' ? (
                <CheckSquare className="w-5 h-5 text-emerald-600" />
              ) : (
                <Square className="w-5 h-5 text-slate-400" />
              )}
            </button>
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={`text-[15px] font-bold ${
                    d.completionStatus === 'Completed'
                      ? 'line-through text-slate-500'
                      : 'text-[#103D29]'
                  }`}
                >
                  {d.title}
                </p>
                <StatusBadge status={d.classification} variant="requirement" />
                <StatusBadge status={d.completionStatus} variant="requirement" />
              </div>
              {d.description && <p className="text-sm text-slate-600">{d.description}</p>}
              {d.sourceEvidence && (
                <p className="text-sm text-emerald-800 flex items-center gap-1 italic">
                  <Quote className="w-3 h-3 text-emerald-600 shrink-0" /> “{d.sourceEvidence}”
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => startEdit(d)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#155B36]"
              title="Edit deliverable"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDelete(d.id)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
              title="Delete deliverable"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const completedConfirmed = confirmed.filter((d) => d.completionStatus === 'Completed').length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center">
            <ListChecks className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[15px] font-bold text-[#103D29]">
              Confirmed Deliverables: {completedConfirmed} / {confirmed.length} Completed
            </p>
            <p className="text-sm text-slate-500">
              Unconfirmed and suggested deliverables are separated below and never mixed into confirmed scope.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Deliverable
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border-2 border-[#78B943] p-5 shadow-card space-y-3"
        >
          <h4 className="text-[15px] font-bold text-[#103D29]">Add Custom Deliverable</h4>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newItem.title}
              onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
              placeholder="Deliverable title *"
              className="px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
            />
            <select
              value={newItem.classification}
              onChange={(e) => setNewItem({ ...newItem, classification: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-[15px] bg-white outline-none focus:border-[#78B943]"
            >
              <option value="Confirmed">Confirmed (client verified)</option>
              <option value="To Be Confirmed">To Be Confirmed</option>
              <option value="Suggested">Suggested (optional idea)</option>
            </select>
          </div>
          <input
            type="text"
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            placeholder="Description"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
          />
          <input
            type="text"
            value={newItem.sourceEvidence}
            onChange={(e) => setNewItem({ ...newItem, sourceEvidence: e.target.value })}
            placeholder="Source evidence quote (optional)"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#155B36] text-white text-sm font-semibold">
              Add Item
            </button>
          </div>
        </form>
      )}

      <section className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-soft space-y-3">
        <h3 className="text-[15px] font-bold text-emerald-900 uppercase tracking-wide">
          Confirmed Deliverables Checklist ({confirmed.length})
        </h3>
        {confirmed.length === 0 ? (
          <p className="text-sm text-slate-500">No confirmed deliverables recorded yet.</p>
        ) : (
          <div className="space-y-2.5">{confirmed.map(renderRow)}</div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-amber-200 p-5 shadow-soft space-y-3">
        <h3 className="text-[15px] font-bold text-amber-900 uppercase tracking-wide">
          To Be Confirmed ({tbc.length})
        </h3>
        {tbc.length === 0 ? (
          <p className="text-sm text-slate-500">No unconfirmed deliverables pending clarification.</p>
        ) : (
          <div className="space-y-2.5">{tbc.map(renderRow)}</div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-soft space-y-3">
        <h3 className="text-[15px] font-bold text-slate-700 uppercase tracking-wide">
          Suggested Deliverables — Not Confirmed ({suggested.length})
        </h3>
        {suggested.length === 0 ? (
          <p className="text-sm text-slate-500">No optional suggestions added.</p>
        ) : (
          <div className="space-y-2.5">{suggested.map(renderRow)}</div>
        )}
      </section>
    </div>
  );
}
