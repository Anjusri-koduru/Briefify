import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[#155B36]/20 bg-white px-6 py-12 shadow-soft">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[#EAF5DF] flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-[#155B36]" />
        </div>
      )}
      <h3 className="text-base font-bold text-[#103D29] mb-1.5">{title}</h3>
      <p className="text-sm text-slate-600 max-w-md mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}
