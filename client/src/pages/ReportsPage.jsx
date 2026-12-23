import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileDown, FileBarChart2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import LoadingState from '../components/LoadingState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { projectService } from '../services/projectService.js';
import { exportBriefToPdf } from '../utils/pdfGenerator.js';
import { formatDate } from '../utils/formatters.js';
import { useToast } from '../context/ToastContext.jsx';

export default function ReportsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProjects = useCallback(async () => {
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
    loadProjects();
  }, [loadProjects]);

  const totalConfirmed = projects.reduce((s, p) => s + (p.analysis?.confirmed || []).length, 0);
  const totalUnclear = projects.reduce((s, p) => s + (p.analysis?.unclear || []).length, 0);
  const totalMissing = projects.reduce((s, p) => s + (p.analysis?.missing || []).length, 0);
  const totalExports = projects.reduce((s, p) => s + (p.pdfExportCount || 0), 0);

  const handleExport = async (project) => {
    try {
      exportBriefToPdf(project);
      await projectService.markPdfExported(project._id);
      toast.success(`Exported PDF for "${project.projectName}".`);
      loadProjects();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      title="Reports"
      subtitle="Evidence summary and downloadable PDF briefs from your workspace"
    >
      {loading ? (
        <LoadingState message="Compiling workspace reports..." />
      ) : error ? (
        <ErrorBanner title="Failed to load reports" message={error} onRetry={loadProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FileBarChart2}
          title="No reports available yet"
          description="Create and analyze a project to generate requirement statistics and exportable PDF reports."
          action={
            <Link
              to="/create-brief"
              className="px-5 py-2.5 rounded-xl bg-[#78B943] text-[#103D29] text-[15px] font-bold"
            >
              Create First Brief
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-soft">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-2" />
              <p className="text-2xl font-extrabold text-[#103D29]">{totalConfirmed}</p>
              <p className="text-sm font-semibold text-slate-500">Confirmed Requirements</p>
            </div>
            <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-soft">
              <AlertTriangle className="w-5 h-5 text-amber-600 mb-2" />
              <p className="text-2xl font-extrabold text-[#103D29]">{totalUnclear}</p>
              <p className="text-sm font-semibold text-slate-500">Unclear Items</p>
            </div>
            <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-soft">
              <XCircle className="w-5 h-5 text-red-600 mb-2" />
              <p className="text-2xl font-extrabold text-[#103D29]">{totalMissing}</p>
              <p className="text-sm font-semibold text-slate-500">Missing Decisions</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#78B943]/40 p-5 shadow-soft">
              <FileDown className="w-5 h-5 text-[#155B36] mb-2" />
              <p className="text-2xl font-extrabold text-[#103D29]">{totalExports}</p>
              <p className="text-sm font-semibold text-slate-500">Total PDF Exports</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#155B36]/10 shadow-soft overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#103D29]">Project Brief Export Directory</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead className="bg-[#F5F6F4] text-sm font-semibold text-slate-600 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Project</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-center">Confirmed</th>
                    <th className="px-4 py-3 text-center">Unclear</th>
                    <th className="px-4 py-3 text-center">Missing</th>
                    <th className="px-4 py-3">Last Export</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.map((p) => (
                    <tr key={p._id} className="hover:bg-[#EAF5DF]/30">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/projects/${p._id}`}
                          className="font-bold text-[#103D29] hover:text-[#155B36]"
                        >
                          {p.projectName}
                        </Link>
                        <p className="text-sm text-slate-500">{p.category}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-emerald-700">
                        {(p.analysis?.confirmed || []).length}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-amber-700">
                        {(p.analysis?.unclear || []).length}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-red-700">
                        {(p.analysis?.missing || []).length}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-500">
                        {p.pdfExportedAt ? formatDate(p.pdfExportedAt, true) : 'Never exported'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleExport(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-sm font-bold"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          Download PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
