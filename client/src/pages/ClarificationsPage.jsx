import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowRight, Copy } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import LoadingState from '../components/LoadingState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { projectService } from '../services/projectService.js';
import { copyTextToClipboard } from '../utils/formatters.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ClarificationsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await projectService.getProjects();
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const allQuestions = projects.flatMap((p) =>
    (p.questions || []).map((q) => ({
      ...q,
      projectId: p._id,
      projectName: p.projectName,
    }))
  );

  const visible =
    statusFilter === 'All'
      ? allQuestions
      : statusFilter === 'Pending'
        ? allQuestions.filter((q) => q.answerStatus === 'Pending')
        : allQuestions.filter((q) => q.answerStatus !== 'Pending');

  const handleCopy = async (text) => {
    await copyTextToClipboard(text);
    toast.success('Question copied to clipboard.');
  };

  return (
    <DashboardLayout
      title="Clarification Questions"
      subtitle="Track every pending and resolved client question across all projects"
    >
      <div className="flex flex-wrap items-center gap-2">
        {['Pending', 'Answered', 'All'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
              statusFilter === tab
                ? 'bg-[#103D29] text-white border-[#103D29]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-[#EAF5DF]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Gathering clarification questions..." />
      ) : error ? (
        <ErrorBanner title="Failed to load clarifications" message={error} onRetry={loadAll} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No clarification questions here"
          description="Questions generated from Unclear and Missing requirements across your projects will appear here."
          action={
            <Link
              to="/create-brief"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#78B943] text-[#103D29] text-[15px] font-bold"
            >
              Create New Brief
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((q) => (
            <div
              key={`${q.projectId}_${q.id}`}
              className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={q.priority} variant="priority" />
                  <StatusBadge status={q.answerStatus} variant="requirement" />
                  <span className="text-sm font-semibold text-[#155B36] bg-[#EAF5DF] px-2 py-0.5 rounded-md">
                    {q.projectName}
                  </span>
                </div>
                <p className="text-[15px] font-bold text-[#103D29]">{q.questionText}</p>
                {q.reasonForAsking && (
                  <p className="text-sm text-slate-600">{q.reasonForAsking}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(q.questionText)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-[#EAF5DF] hover:text-[#155B36]"
                  title="Copy question"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <Link
                  to={`/projects/${q.projectId}?tab=clarifications`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold"
                >
                  Answer
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
