
import React from 'react';
import {
  AlertTriangle,
  Database,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function DatabaseNotice({ showAiNotice = false }) {
  const { systemStatus, refreshSystemStatus } = useAuth();

  if (!systemStatus.checked) return null;

  return (
    <div className="space-y-2.5">

      {/* Backend Connection Notice */}
      {!systemStatus.backendReachable && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3 text-red-900">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />

          <div className="flex-1 text-[15px]">
            <p className="font-semibold">
              Backend Server Unreachable
            </p>
            <p className="text-red-800 mt-0.5">
              Unable to connect to the Briefify AI backend.
              Please check your internet connection or try again
              in a moment.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshSystemStatus}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Check
          </button>
        </div>
      )}

      {/* MongoDB Connection Notice */}
      {systemStatus.backendReachable &&
        !systemStatus.databaseConnected && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-3 text-amber-950">
            <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />

            <div className="flex-1 text-[15px]">
              <p className="font-semibold">
                MongoDB Not Connected — Action Required
              </p>
              <p className="text-amber-900 mt-0.5">
                {systemStatus.databaseMessage ||
                  'Database connection is currently unavailable. Please try again later.'}
              </p>
            </div>

            <button
              type="button"
              onClick={refreshSystemStatus}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-sm font-semibold text-amber-900 hover:bg-amber-100 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recheck
            </button>
          </div>
        )}

      {/* Gemini AI Notice */}
      {showAiNotice &&
        systemStatus.backendReachable &&
        !systemStatus.geminiConfigured && (
          <div className="rounded-xl border border-[#78B943]/40 bg-[#EAF5DF] px-4 py-3 flex items-start gap-3 text-[#103D29]">
            <Sparkles className="w-5 h-5 text-[#155B36] shrink-0 mt-0.5" />

            <div className="flex-1 text-[15px]">
              <p className="font-semibold">
                Basic Rule-Based Analysis Mode Active
              </p>
              <p className="text-[#155B36] mt-0.5">
                Advanced AI analysis is currently unavailable.
                Requirement extraction is using conservative
                rule-based analysis. Please try again later.
              </p>
            </div>
          </div>
        )}

    </div>
  );
}
