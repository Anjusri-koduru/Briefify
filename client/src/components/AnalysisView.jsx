import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Quote,
  Sparkles,
  Pencil,
  Trash2,
  Check,
  X,
  MessageSquareQuote,
  ShieldAlert,
  Users,
  CalendarClock,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

export default function AnalysisView({ project, onSaveAnalysis, saving }) {
  const [filter, setFilter] = useState('All');
  const [editing, setEditing] = useState(null); // { bucket, id, title, detail, note }

  const analysis = project.analysis || {};
  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const vagueWords = analysis.vagueWords || [];
  const responsibilities = analysis.responsibilities || { client: [], developer: [] };
  const constraints = analysis.constraints || {};

  const totalCount = confirmed.length + unclear.length + missing.length;
  const pct = (n) => (totalCount ? Math.round((n / totalCount) * 100) : 0);

  const startEdit = (bucket, item) => {
    setEditing({
      bucket,
      id: item.id,
      title: bucket === 'missing' ? item.field : item.title,
      detail:
        bucket === 'confirmed'
          ? item.description
          : bucket === 'unclear'
            ? item.whyUnclear
            : item.whyItMatters,
      extra: bucket === 'unclear' ? item.informationNeeded : item.category || '',
      note: '',
    });
  };

  const commitEdit = async () => {
    if (!editing || !editing.title.trim()) return;
    const updatedAnalysis = {
      confirmed: [...confirmed],
      unclear: [...unclear],
      missing: [...missing],
    };

    const list = updatedAnalysis[editing.bucket];
    const idx = list.findIndex((i) => i.id === editing.id);
    if (idx === -1) return;

    const current = { ...list[idx] };
    const history = Array.isArray(current.editHistory) ? [...current.editHistory] : [];

    if (editing.bucket === 'confirmed') {
      history.push({
        previousTitle: current.title,
        previousDescription: current.description,
        note: editing.note.trim() || 'Edited by user (source quote preserved)',
        editedAt: new Date().toISOString(),
      });
      current.title = editing.title.trim();
      current.description = editing.detail.trim();
      current.edited = true;
      current.editHistory = history;
    } else if (editing.bucket === 'unclear') {
      history.push({
        previousTitle: current.title,
        previousWhyUnclear: current.whyUnclear,
        note: editing.note.trim() || 'Edited by user (original phrase preserved)',
        editedAt: new Date().toISOString(),
      });
      current.title = editing.title.trim();
      current.whyUnclear = editing.detail.trim();
      current.informationNeeded = editing.extra.trim();
      current.edited = true;
      current.editHistory = history;
    } else {
      history.push({
        previousField: current.field,
        previousWhyItMatters: current.whyItMatters,
        note: editing.note.trim() || 'Edited by user',
        editedAt: new Date().toISOString(),
      });
      current.field = editing.title.trim();
      current.whyItMatters = editing.detail.trim();
      current.edited = true;
      current.editHistory = history;
    }

    list[idx] = current;
    await onSaveAnalysis(updatedAnalysis, `Edited ${editing.bucket} item "${editing.title.trim()}"`);
    setEditing(null);
  };

  const handleDelete = async (bucket, id, label) => {
    const updatedAnalysis = {
      confirmed: bucket === 'confirmed' ? confirmed.filter((i) => i.id !== id) : confirmed,
      unclear: bucket === 'unclear' ? unclear.filter((i) => i.id !== id) : unclear,
      missing: bucket === 'missing' ? missing.filter((i) => i.id !== id) : missing,
    };
    await onSaveAnalysis(updatedAnalysis, `Removed ${bucket} item "${label}"`);
  };

  const constraintEntries = [
    ['Deadlines', constraints.deadlines],
    ['Budget', constraints.budget],
    ['Platforms', constraints.platforms],
    ['Technologies', constraints.technologies],
    ['Languages', constraints.languages],
    ['Integrations', constraints.integrations],
    ['Other', constraints.other],
  ].filter(([, list]) => Array.isArray(list) && list.length > 0);

  return (
    <div className="space-y-6">
      {/* Mode Notice */}
      {analysis.notice && (
        <div
          className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-[15px] ${
            analysis.mode === 'gemini'
              ? 'bg-[#EAF5DF] border-[#78B943]/40 text-[#103D29]'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <Sparkles
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              analysis.mode === 'gemini' ? 'text-[#155B36]' : 'text-amber-700'
            }`}
          />
          <div>
            <p className="font-semibold">
              {analysis.mode === 'gemini'
                ? `Google Gemini AI Analysis (${analysis.model || 'gemini-3.8-flash'})`
                : 'Conservative Rule-Based Fallback Mode'}
            </p>
            <p className="opacity-90 mt-0.5">{analysis.notice}</p>
          </div>
        </div>
      )}

      {/* Principle + Original Request + Distribution */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft flex flex-col">
          <div className="flex items-center gap-2 text-[15px] font-bold text-[#103D29] mb-2">
            <MessageSquareQuote className="w-4.5 h-4.5 text-[#78B943]" />
            Original Client Request (Primary Source of Truth)
          </div>
          <div className="rounded-xl bg-[#F5F6F4] border border-slate-200 p-4 text-[15px] text-slate-800 whitespace-pre-wrap leading-relaxed flex-1">
            {project.originalRequest}
          </div>
          <p className="text-sm text-slate-500 mt-3">
            Confirmed requirements are extracted from the client’s original request. Unclear and Missing items require client clarification.
          </p>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-4">
          <h3 className="text-[15px] font-bold text-[#103D29]">Requirement Distribution</h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-2xl font-extrabold text-emerald-700">{confirmed.length}</p>
              <p className="text-sm font-semibold text-emerald-900">Confirmed</p>
              <p className="text-[11px] text-emerald-700/80">{pct(confirmed.length)}%</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="text-2xl font-extrabold text-amber-700">{unclear.length}</p>
              <p className="text-sm font-semibold text-amber-900">Unclear</p>
              <p className="text-[11px] text-amber-700/80">{pct(unclear.length)}%</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200 p-3">
              <p className="text-2xl font-extrabold text-red-700">{missing.length}</p>
              <p className="text-sm font-semibold text-red-900">Missing</p>
              <p className="text-[11px] text-red-700/80">{pct(missing.length)}%</p>
            </div>
          </div>

          <div className="h-3 rounded-full overflow-hidden flex bg-slate-100">
            {confirmed.length > 0 && (
              <div style={{ width: `${pct(confirmed.length)}%` }} className="bg-emerald-600 transition-all" />
            )}
            {unclear.length > 0 && (
              <div style={{ width: `${pct(unclear.length)}%` }} className="bg-amber-500 transition-all" />
            )}
            {missing.length > 0 && (
              <div style={{ width: `${pct(missing.length)}%` }} className="bg-red-500 transition-all" />
            )}
          </div>

          <div className="pt-1 flex flex-wrap gap-2">
            {['All', 'Confirmed', 'Unclear', 'Missing'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                  filter === tab
                    ? 'bg-[#103D29] text-white border-[#103D29]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-[#EAF5DF]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline Edit Panel */}
      {editing && (
        <div className="rounded-2xl border-2 border-[#78B943] bg-white p-5 shadow-card space-y-3 animate-slide-up">
          <div className="flex items-center justify-between">
            <h4 className="text-[15px] font-bold text-[#103D29]">
              Edit {editing.bucket.charAt(0).toUpperCase() + editing.bucket.slice(1)} Requirement (Source Preserved)
            </h4>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">
                {editing.bucket === 'missing' ? 'Missing Field' : 'Requirement Name'}
              </label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] focus:border-[#78B943] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Edit Note (recorded in history)</label>
              <input
                type="text"
                value={editing.note}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                placeholder="Reason for edit"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] focus:border-[#78B943] outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">
              {editing.bucket === 'confirmed'
                ? 'Description'
                : editing.bucket === 'unclear'
                  ? 'Why It Is Unclear'
                  : 'Why It Matters'}
            </label>
            <textarea
              rows={2}
              value={editing.detail}
              onChange={(e) => setEditing({ ...editing, detail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] focus:border-[#78B943] outline-none"
            />
          </div>
          {editing.bucket === 'unclear' && (
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Information Needed</label>
              <input
                type="text"
                value={editing.extra}
                onChange={(e) => setEditing({ ...editing, extra: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-[15px] focus:border-[#78B943] outline-none"
              />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={commitEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* Three Clearly Separated Cards */}
      <div className="space-y-6">
        {(filter === 'All' || filter === 'Confirmed') && (
          <section className="rounded-2xl border border-emerald-200 bg-white overflow-hidden shadow-soft">
            <div className="px-5 py-3.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <h3 className="text-[15px] font-bold text-emerald-950 uppercase tracking-wide">
                  Confirmed Requirements
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-sm font-bold">
                {confirmed.length}
              </span>
            </div>
            <div className="p-5 grid md:grid-cols-2 gap-4">
              {confirmed.length === 0 ? (
                <p className="text-[15px] text-slate-500 col-span-2">
                  No confirmed requirements extracted yet.
                </p>
              ) : (
                confirmed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-[15px] font-bold text-[#103D29]">{item.title}</h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <StatusBadge status="Confirmed" variant="requirement" />
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                            {item.category}
                          </span>
                          {item.edited && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EAF5DF] text-[#155B36]">
                              Edited
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit('confirmed', item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#155B36]"
                          title="Edit requirement"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete('confirmed', item.id, item.title)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete requirement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.description && (
                      <p className="text-sm text-slate-700 leading-relaxed">{item.description}</p>
                    )}
                    {item.sourceQuote && (
                      <div className="rounded-lg bg-white border border-emerald-200/70 px-3 py-2 text-sm text-emerald-900 flex items-start gap-2">
                        <Quote className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">
                            {item.sourceType === 'client_answer' ? 'Client Answer Evidence: ' : 'Source Quotation: '}
                          </span>
                          <span className="italic">“{item.sourceQuote}”</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {(filter === 'All' || filter === 'Unclear') && (
          <section className="rounded-2xl border border-amber-200 bg-white overflow-hidden shadow-soft">
            <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="text-[15px] font-bold text-amber-950 uppercase tracking-wide">
                  Unclear Requirements
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-sm font-bold">
                {unclear.length}
              </span>
            </div>
            <div className="p-5 grid md:grid-cols-2 gap-4">
              {unclear.length === 0 ? (
                <p className="text-[15px] text-slate-500 col-span-2">
                  No unclear items flagged.
                </p>
              ) : (
                unclear.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-amber-200/90 bg-amber-50/30 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-[15px] font-bold text-[#103D29]">{item.title}</h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <StatusBadge status="Unclear" variant="requirement" />
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                            {item.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit('unclear', item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#155B36]"
                          title="Edit item"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete('unclear', item.id, item.title)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {item.originalPhrase && (
                      <p className="text-sm text-amber-900 bg-white border border-amber-200/70 rounded-lg px-3 py-1.5 italic">
                        Original phrase: “{item.originalPhrase}”
                      </p>
                    )}
                    <p className="text-sm text-slate-700 leading-relaxed">
                      <span className="font-semibold text-amber-950">Why unclear:</span> {item.whyUnclear}
                    </p>
                    {item.informationNeeded && (
                      <p className="text-sm text-[#155B36] bg-[#EAF5DF]/70 rounded-lg px-3 py-1.5">
                        <span className="font-semibold">Needed:</span> {item.informationNeeded}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {(filter === 'All' || filter === 'Missing') && (
          <section className="rounded-2xl border border-red-200 bg-white overflow-hidden shadow-soft">
            <div className="px-5 py-3.5 bg-red-50 border-b border-red-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600" />
                <h3 className="text-[15px] font-bold text-red-950 uppercase tracking-wide">
                  Missing Requirements
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-sm font-bold">
                {missing.length}
              </span>
            </div>
            <div className="p-5 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {missing.length === 0 ? (
                <p className="text-[15px] text-slate-500 col-span-3">
                  All standard scoping areas are currently covered or clarified.
                </p>
              ) : (
                missing.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-red-200/80 bg-red-50/25 p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-[15px] font-bold text-[#103D29]">{item.field}</h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <StatusBadge status="Missing" variant="requirement" />
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                            {item.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit('missing', item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-[#155B36]"
                          title="Edit item"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete('missing', item.id, item.field)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{item.whyItMatters}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>

      {/* Vague Words, Responsibilities & Constraints */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-bold text-[#103D29]">
            <ShieldAlert className="w-4.5 h-4.5 text-amber-600" />
            Vague Words Detected ({vagueWords.length})
          </div>
          {vagueWords.length === 0 ? (
            <p className="text-sm text-slate-500">No ambiguous terms flagged in this request.</p>
          ) : (
            <div className="space-y-2.5">
              {vagueWords.map((v) => (
                <div key={v.id} className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-3 text-sm space-y-1">
                  <span className="inline-block font-bold text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded">
                    “{v.phrase}”
                  </span>
                  <p className="text-slate-700">{v.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-bold text-[#103D29]">
            <Users className="w-4.5 h-4.5 text-[#155B36]" />
            Responsibilities
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="font-semibold text-[#155B36] mb-1">Client Responsibilities</p>
              <ul className="space-y-1 text-slate-700">
                {(responsibilities.client || []).map((r, i) => (
                  <li key={i} className="rounded-lg bg-[#F5F6F4] p-2">{r.item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#155B36] mb-1">Developer Responsibilities</p>
              <ul className="space-y-1 text-slate-700">
                {(responsibilities.developer || []).map((r, i) => (
                  <li key={i} className="rounded-lg bg-[#F5F6F4] p-2">{r.item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-bold text-[#103D29]">
            <CalendarClock className="w-4.5 h-4.5 text-[#155B36]" />
            Explicit Constraints
          </div>
          {constraintEntries.length === 0 ? (
            <p className="text-sm text-slate-500">
              No explicit deadlines, budget, or technology constraints stated. Marked as To Be Confirmed.
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {constraintEntries.map(([label, items]) => (
                <div key={label} className="rounded-lg bg-[#F5F6F4] p-2.5">
                  <p className="font-bold text-[#155B36]">{label}</p>
                  {items.map((c, idx) => (
                    <p key={idx} className="text-slate-700 mt-0.5">{c.value}</p>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
