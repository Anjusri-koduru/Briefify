import React from 'react';
import { STATUS_STYLES, PRIORITY_STYLES } from '../utils/constants.js';

export default function StatusBadge({ status, variant = 'project' }) {
  if (variant === 'priority') {
    const cls = PRIORITY_STYLES[status] || PRIORITY_STYLES.Medium;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-semibold border ${cls}`}>
        {status} Priority
      </span>
    );
  }

  if (variant === 'requirement') {
    const map = {
      Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      Unclear: 'bg-amber-50 text-amber-800 border-amber-200',
      Missing: 'bg-red-50 text-red-700 border-red-200',
      'To Be Confirmed': 'bg-amber-50 text-amber-800 border-amber-200',
      Suggested: 'bg-slate-100 text-slate-700 border-slate-200',
      Pending: 'bg-amber-50 text-amber-800 border-amber-200',
      Answered: 'bg-sky-50 text-sky-700 border-sky-200',
      Resolved: 'bg-[#EAF5DF] text-[#155B36] border-[#78B943]/40',
      Completed: 'bg-[#EAF5DF] text-[#155B36] border-[#78B943]/40',
    };
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold border ${
          map[status] || 'bg-slate-100 text-slate-700 border-slate-200'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            status === 'Confirmed' || status === 'Resolved' || status === 'Completed'
              ? 'bg-emerald-600'
              : status === 'Unclear' || status === 'Pending' || status === 'To Be Confirmed'
                ? 'bg-amber-500'
                : status === 'Missing'
                  ? 'bg-red-500'
                  : 'bg-slate-400'
          }`}
        />
        {status}
      </span>
    );
  }

  const cls = STATUS_STYLES[status] || STATUS_STYLES.Draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold border ${cls}`}>
      {status}
    </span>
  );
}
