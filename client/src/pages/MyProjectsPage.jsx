import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  ExternalLink,
  FolderKanban,
  FileDown,
  History,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import LoadingState from '../components/LoadingState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { projectService } from '../services/projectService.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { PROJECT_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/formatters.js';

export default function MyProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await projectService.getProjects({
        search: debouncedSearch,
        status: statusFilter,
        sort,
      });
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sort]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectService.deleteProject(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.projectName}".`);
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Projects"
      subtitle="Search, filter, manage, and export all your requirement briefs"
      actions={
        <Link
          to="/create-brief"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Brief
        </Link>
      }
    >
      <div className="bg-white rounded-2xl border border-[#155B36]/10 p-4 shadow-soft flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project name, client, or category..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:border-[#78B943] outline-none text-[15px]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[15px] outline-none focus:border-[#78B943]"
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[15px] outline-none focus:border-[#78B943]"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading your projects..." />
      ) : error ? (
        <ErrorBanner title="Failed to load projects" message={error} onRetry={fetchProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={search || statusFilter ? 'No matching projects found' : 'No projects yet'}
          description={
            search || statusFilter
              ? 'Try clearing your search term or status filter.'
              : 'Create your first brief to start extracting evidence-based project requirements.'
          }
          action={
            <Link
              to="/create-brief"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-[15px] font-bold"
            >
              <Plus className="w-4 h-4" />
              Create New Brief
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-2xl border border-[#155B36]/10 p-5 shadow-soft hover:shadow-card transition-all flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/projects/${p._id}`}
                    className="text-base font-bold text-[#103D29] hover:text-[#155B36] line-clamp-1"
                  >
                    {p.projectName}
                  </Link>
                  <p className="text-sm text-slate-500 mt-0.5 truncate">
                    {p.category}
                    {p.clientName ? ` • ${p.clientName}` : ''}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 py-2">
                  <p className="font-extrabold text-emerald-700 text-[15px]">
                    {(p.analysis?.confirmed || []).length}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-900">Confirmed</p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200/70 py-2">
                  <p className="font-extrabold text-amber-700 text-[15px]">
                    {(p.analysis?.unclear || []).length}
                  </p>
                  <p className="text-[10px] font-semibold text-amber-900">Unclear</p>
                </div>
                <div className="rounded-xl bg-red-50 border border-red-200/70 py-2">
                  <p className="font-extrabold text-red-700 text-[15px]">
                    {(p.analysis?.missing || []).length}
                  </p>
                  <p className="text-[10px] font-semibold text-red-900">Missing</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1">
                  <History className="w-3 h-3" /> v{p.currentVersion || 1} • {formatDate(p.updatedAt)}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#155B36]">
                  <FileDown className="w-3 h-3" />
                  {p.pdfExportCount > 0 ? `PDF exported (${p.pdfExportCount}x)` : 'Not exported'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/projects/${p._id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF5DF] hover:bg-[#dceecb] text-[#155B36] text-sm font-bold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Workspace
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                  title="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleteTarget?.projectName}" and all of its revision history? This cannot be undone.`}
        confirmLabel="Delete Project"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
