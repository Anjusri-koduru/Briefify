import React from 'react';
import { FileCheck2 } from 'lucide-react';

export default function Logo({ light = false, size = 'md' }) {
  const boxSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconSize = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} rounded-xl flex items-center justify-center shadow-sm ${
          light
            ? 'bg-[#78B943] text-[#103D29]'
            : 'bg-[#103D29] text-[#78B943]'
        }`}
      >
        <FileCheck2 className={iconSize} strokeWidth={2.4} />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-tight ${textSize} ${
            light ? 'text-white' : 'text-[#103D29]'
          }`}
          style={{ fontFamily: 'Plus Jakarta Sans, Inter, sans-serif' }}
        >
          Briefify <span className="text-[#78B943]">AI</span>
        </span>
      </div>
    </div>
  );
}
