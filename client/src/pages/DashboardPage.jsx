import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  FileCheck2,
  HelpCircle,
  FileEdit,
  Plus,
  ArrowRight,
  Clock,
  Sparkles,
  History,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import LoadingState from '../components/LoadingState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { projectService } from '../services/projectService.js';
import { formatRelativeTime } from '../utils/formatters.js';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const stats = await projectService.getDashboardStats();
      setData(stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary || {
    totalProjects: 0,
    completedBriefs: 0,
    pendingClarifications: 0,
    draftProjects: 0,
  };
  const recentProjects = data?.recentProjects || [];
  const recentActivity = data?.recentActivity || [];

  const cards = [
    {
      label: 'Total Projects',
      value: summary.totalProjects,
      icon: FolderKanban,
      accent: 'bg-[#EAF5DF] text-[#155B36]',
    },
    {
      label: 'Completed Briefs',
      value: summary.completedBriefs,
      icon: FileCheck2,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Pending Clarifications',
      value: summary.pendingClarifications,
      icon: HelpCircle,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Draft Projects',
      value: summary.draftProjects,
      icon: FileEdit,
      accent: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <DashboardLayout
      title="Overview"
      subtitle="Live metrics pulled directly from your Briefify AI workspace"
      actions={
        <Link
          to="/create-brief"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-semibold transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Create New Brief</span>
        </Link>
      }
    >
      {loading ? (
        <LoadingState message="Loading your workspace statistics..." />
      ) : error ? (
        <ErrorBanner title="Could not load dashboard" message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map(({ label, value, icon: Icon, accent }) => (
              <div
                key={label}
                className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
                  <p className="text-3xl font-extrabold text-[#103D29] mt-1">{value}</p>
                </div>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${accent}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            ))}
          </div>

          {recentProjects.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Welcome to your Project Clarity Workspace"
              description="You haven’t created any project briefs yet. Paste a real client request to classify requirements as Confirmed, Unclear, or Missing with verifiable evidence."
              action={
                <Link
                  to="/create-brief"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-[15px] font-bold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Your First Brief
                </Link>
              }
            />
          ) : (
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Recent Projects */}
              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#155B36]/10 shadow-soft overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#103D29]">Recent Projects</h2>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#155B36] hover:text-[#78B943]"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="divide-y divide-slate-100">
                  {recentProjects.map((project) => (
                    <Link
                      key={project._id}
                      to={`/projects/${project._id}`}
                      className="block px-5 py-4 hover:bg-[#EAF5DF]/40 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-[#103D29] truncate">
                            {project.projectName}
                          </p>
                          <p className="text-sm text-slate-500">
                            {project.category}
                            {project.clientName ? ` • ${project.clientName}` : ''}
                          </p>
                        </div>
                        <StatusBadge status={project.status} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm mb-2.5">
                        <span className="font-semibold text-emerald-700">
                          {project.confirmedCount} Confirmed
                        </span>
                        <span className="font-semibold text-amber-700">
                          {project.unclearCount} Unclear
                        </span>
                        <span className="font-semibold text-red-700">
                          {project.missingCount} Missing
                        </span>
                        <span className="text-slate-400 inline-flex items-center gap-1 ml-auto">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(project.updatedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#78B943] transition-all"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-[#155B36] w-9 text-right">
                          {project.progress}%
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-[#155B36]/10 shadow-soft overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                  <History className="w-4.5 h-4.5 text-[#155B36]" />
                  <h2 className="text-base font-bold text-[#103D29]">Recent Activity</h2>
                </div>
                <div className="p-5 flex-1">
                  {recentActivity.length === 0 ? (
                    <p className="text-sm text-slate-500">No revision activity yet.</p>
                  ) : (
                    <ul className="space-y-4">
                      {recentActivity.map((act) => (
                        <li key={act.id} className="relative pl-5 border-l-2 border-[#EAF5DF]">
                          <span
                            className={`absolute -left-[5px] top-1 w-2 h-2 rounded-full ${
                              act.isApprovedSnapshot ? 'bg-[#155B36]' : 'bg-[#78B943]'
                            }`}
                          />
                          <Link
                            to={`/projects/${act.projectId}`}
                            className="text-sm font-bold text-[#103D29] hover:text-[#155B36]"
                          >
                            {act.projectName} · v{act.versionNumber}
                          </Link>
                          <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">
                            {act.note || act.summary}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {formatRelativeTime(act.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
