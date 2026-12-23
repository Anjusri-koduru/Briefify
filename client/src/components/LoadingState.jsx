import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading...', compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8' : 'py-16'
      }`}
    >
      <div className="w-11 h-11 rounded-2xl bg-[#EAF5DF] flex items-center justify-center mb-3">
        <Loader2 className="w-5 h-5 text-[#155B36] animate-spin" />
      </div>
      <p className="text-sm font-medium text-[#155B36]">{message}</p>
    </div>
  );
}
