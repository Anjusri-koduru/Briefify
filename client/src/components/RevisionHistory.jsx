import React, { useState } from 'react';
import { History, Plus, GitCompare, ShieldCheck } from 'lucide-react';
import { formatDate } from '../utils/formatters.js';

export default function RevisionHistory({ revisions = [], onCreateCheckpoint, loading }) {
  const [selectedId, setSelectedId] = useState(revisions[0]?._id || null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const selected = revisions.find((r) => r._id === selectedId) || revisions[0] || null;

  const handleCheckpoint = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateCheckpoint(note.trim() || 'Manual version checkpoint');
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCheckpoint}
        className="bg-white rounded-2xl border border-[#155B36]/10 p-4 shadow-soft flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note for new snapshot (e.g., After discovery call #2)"
          className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 text-[15px] outline-none focus:border-[#78B943]"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Version Checkpoint'}
        </button>
      </form>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-[15px] text-slate-500">
          Loading revision history...
        </div>
      ) : revisions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <History className="w-9 h-9 text-[#155B36]/40 mx-auto mb-2" />
          <p className="text-[15px] font-semibold text-[#103D29]">No revisions recorded yet</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Timeline */}
          <div className="lg:col-span-4 space-y-2.5">
            {revisions.map((rev) => {
              const isSelected = selected?._id === rev._id;
              return (
                <button
                  key={rev._id}
                  type="button"
                  onClick={() => setSelectedId(rev._id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all ${
                    isSelected
                      ? 'bg-[#EAF5DF] border-[#78B943] shadow-sm'
                      : 'bg-white border-slate-200 hover:border-[#78B943]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#103D29]">
                      Version v{rev.versionNumber}
                      {rev.isApprovedSnapshot && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#155B36] text-white">
                          <ShieldCheck className="w-3 h-3" /> Approved
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#155B36]">
                    {rev.changeSummary?.headline || rev.note || 'Updated snapshot'}
                  </p>
                  {rev.note && (
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{rev.note}</p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Comparison Panel */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-5">
            {selected && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <GitCompare className="w-5 h-5 text-[#155B36]" />
                    <h3 className="text-base font-bold text-[#103D29]">
                      Comparison: Previous Version vs. v{selected.versionNumber}
                    </h3>
                  </div>
                  <span className="text-sm text-slate-500">
                    {formatDate(selected.createdAt, true)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                    <p className="text-xl font-extrabold text-emerald-700">
                      {(selected.changeSummary?.added || []).length}
                    </p>
                    <p className="text-sm font-semibold text-emerald-900">Added</p>
                  </div>
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3">
                    <p className="text-xl font-extrabold text-red-700">
                      {(selected.changeSummary?.removed || []).length}
                    </p>
                    <p className="text-sm font-semibold text-red-900">Removed</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                    <p className="text-xl font-extrabold text-amber-700">
                      {(selected.changeSummary?.modified || []).length}
                    </p>
                    <p className="text-sm font-semibold text-amber-900">Modified</p>
                  </div>
                </div>

                {/* Previous vs Current counts */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#F5F6F4] border border-slate-200 p-4 space-y-1.5 text-sm">
                    <p className="font-bold text-slate-600 uppercase tracking-wide">Previous Version</p>
                    <p>Status: <strong>{selected.previousData?.status || 'None (Initial)'}</strong></p>
                    <p>Confirmed: <strong>{(selected.previousData?.confirmed || []).length}</strong></p>
                    <p>Unclear: <strong>{(selected.previousData?.unclear || []).length}</strong></p>
                    <p>Missing: <strong>{(selected.previousData?.missing || []).length}</strong></p>
                    <p>Deliverables: <strong>{(selected.previousData?.deliverables || []).length}</strong></p>
                  </div>
                  <div className="rounded-xl bg-[#EAF5DF]/70 border border-[#78B943]/40 p-4 space-y-1.5 text-sm">
                    <p className="font-bold text-[#155B36] uppercase tracking-wide">Version v{selected.versionNumber}</p>
                    <p>Status: <strong>{selected.currentData?.status || '—'}</strong></p>
                    <p>Confirmed: <strong>{(selected.currentData?.confirmed || []).length}</strong></p>
                    <p>Unclear: <strong>{(selected.currentData?.unclear || []).length}</strong></p>
                    <p>Missing: <strong>{(selected.currentData?.missing || []).length}</strong></p>
                    <p>Deliverables: <strong>{(selected.currentData?.deliverables || []).length}</strong></p>
                  </div>
                </div>

                {/* Detailed Changes */}
                <div className="space-y-3 text-sm">
                  {(selected.changeSummary?.added || []).length > 0 && (
                    <div>
                      <p className="font-bold text-emerald-800 mb-1.5">Added Items</p>
                      <ul className="space-y-1">
                        {selected.changeSummary.added.map((a, i) => (
                          <li key={i} className="rounded-lg bg-emerald-50 border border-emerald-200/70 px-3 py-2 text-emerald-950">
                            <span className="font-semibold">[{a.section}]</span> {a.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(selected.changeSummary?.removed || []).length > 0 && (
                    <div>
                      <p className="font-bold text-red-800 mb-1.5">Removed Items</p>
                      <ul className="space-y-1">
                        {selected.changeSummary.removed.map((r, i) => (
                          <li key={i} className="rounded-lg bg-red-50 border border-red-200/70 px-3 py-2 text-red-950">
                            <span className="font-semibold">[{r.section}]</span> {r.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(selected.changeSummary?.modified || []).length > 0 && (
                    <div>
                      <p className="font-bold text-amber-800 mb-1.5">Modified Items</p>
                      <ul className="space-y-1">
                        {selected.changeSummary.modified.map((m, i) => (
                          <li key={i} className="rounded-lg bg-amber-50 border border-amber-200/70 px-3 py-2 text-amber-950">
                            <span className="font-semibold">[{m.section}]</span> {m.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
