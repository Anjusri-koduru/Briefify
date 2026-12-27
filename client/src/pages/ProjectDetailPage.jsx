import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  FileDown,
  ClipboardList,
  HelpCircle,
  MessageSquareText,
  FileText,
  ListChecks,
  History,
  Loader2,
  ShieldCheck,
  Share2,
  Gauge,
  GitCompare,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import AnalysisView from '../components/AnalysisView.jsx';
import QuestionsPanel from '../components/QuestionsPanel.jsx';
import ClarificationsPanel from '../components/ClarificationsPanel.jsx';
import BriefEditor from '../components/BriefEditor.jsx';
import DeliverablesPanel from '../components/DeliverablesPanel.jsx';
import RevisionHistory from '../components/RevisionHistory.jsx';
import FinalReviewModal from '../components/FinalReviewModal.jsx';
import ClientCollaborationPanel from '../components/ClientCollaborationPanel.jsx';
import ValidationDashboard from '../components/ValidationDashboard.jsx';
import ScopeChangePanel from '../components/ScopeChangePanel.jsx';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { exportBriefToPdf } from '../utils/pdfGenerator.js';
import { buildBriefPlainText, copyTextToClipboard } from '../utils/formatters.js';

const TABS = [
  { id: 'analysis', label: 'Analysis', icon: ClipboardList },
  { id: 'validation', label: 'Advanced Validation', icon: Gauge },
  { id: 'questions', label: 'Questions', icon: HelpCircle },
  { id: 'clarifications', label: 'Clarifications', icon: MessageSquareText },
  { id: 'collaboration', label: 'Client Collaboration', icon: Share2 },
  { id: 'brief', label: 'Brief Document', icon: FileText },
  { id: 'deliverables', label: 'Deliverables', icon: ListChecks },
  { id: 'scope-changes', label: 'Scope Change Analysis', icon: GitCompare },
  { id: 'revisions', label: 'Revisions', icon: History },
];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const initialTab = searchParams.get('tab') || 'analysis';
  const [activeTab, setActiveTab] = useState(TABS.some((t) => t.id === initialTab) ? initialTab : 'analysis');
  const [project, setProject] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revisionsLoading, setRevisionsLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const p = await projectService.getProjectById(id);
      setProject(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadRevisions = useCallback(async () => {
    setRevisionsLoading(true);
    try {
      const data = await projectService.getRevisions(id);
      setRevisions(data.revisions || []);
    } catch {
      // handled silently if project error already shown
    } finally {
      setRevisionsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (activeTab === 'revisions') {
      loadRevisions();
    }
  }, [activeTab, loadRevisions]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const result = await projectService.analyzeProject(id);
      setProject(result.project);
      toast.success(
        result.mode === 'gemini'
          ? 'Re-analyzed with Google Gemini AI.'
          : 'Re-analyzed using conservative rule-based mode.'
      );
      if (activeTab === 'revisions') loadRevisions();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveAnalysis = async (analysis, editNote) => {
    setSaving(true);
    try {
      const updated = await projectService.updateProject(id, { analysis, editNote });
      setProject(updated);
      toast.success('Requirements updated and saved to revision history.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = async (payload) => {
    try {
      const data = await projectService.createQuestion(id, payload);
      setProject((prev) => ({ ...prev, questions: data.questions }));
      toast.success('Clarification question added.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateQuestion = async (questionId, payload) => {
    try {
      const data = await projectService.updateQuestion(id, questionId, payload);
      setProject((prev) => ({ ...prev, questions: data.questions }));
      toast.success('Question updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    try {
      const data = await projectService.deleteQuestion(id, questionId);
      setProject((prev) => ({ ...prev, questions: data.questions }));
      toast.success('Question deleted.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveAnswer = async (payload) => {
    try {
      const data = await projectService.createAnswer(id, payload);
      setProject(data.project);
      toast.success('Client answer saved as new evidence.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateAnswer = async (answerId, payload) => {
    try {
      const data = await projectService.updateAnswer(id, answerId, payload);
      setProject(data.project);
      toast.success('Client answer updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveBrief = async (payload) => {
    setSaving(true);
    try {
      const data = await projectService.updateBrief(id, payload);
      setProject(data.project);
      toast.success('Project Requirements Document saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateBrief = async () => {
    setSaving(true);
    try {
      const data = await projectService.updateBrief(id, { regenerate: true });
      setProject(data.project);
      toast.success('Brief synchronized from latest confirmed evidence.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDeliverables = async (deliverables) => {
    setSaving(true);
    try {
      const data = await projectService.updateDeliverables(id, deliverables);
      setProject(data.project);
      toast.success('Deliverables checklist saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCheckpoint = async (note) => {
    try {
      await projectService.createRevision(id, note);
      toast.success('Revision checkpoint created.');
      await loadProject();
      await loadRevisions();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleApprove = async (payload) => {
    setSaving(true);
    try {
      const updated = await projectService.approveBrief(id, payload);
      setProject(updated);
      setApprovalOpen(false);
      toast.success('Brief approved and saved as an immutable snapshot.');
      if (activeTab === 'revisions') loadRevisions();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!project) return;
    try {
      exportBriefToPdf(project);
      const exportInfo = await projectService.markPdfExported(id);
      setProject((prev) => ({
        ...prev,
        pdfExportedAt: exportInfo.pdfExportedAt,
        pdfExportCount: exportInfo.pdfExportCount,
      }));
      toast.success('PDF brief downloaded successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not export PDF.');
    }
  };

  const handleCopyBrief = async () => {
    if (!project) return;
    await copyTextToClipboard(buildBriefPlainText(project));
    toast.success('Complete project brief copied to clipboard.');
  };

  return (
    <DashboardLayout
      title={project?.projectName || 'Project Workspace'}
      subtitle={
        project
          ? `${project.category}${project.clientName ? ` • Client: ${project.clientName}` : ''} • Version v${project.currentVersion || 1}`
          : 'Loading project details...'
      }
      actions={
        project && (
          <div className="flex items-center gap-2">
            <StatusBadge status={project.status} />
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36] disabled:opacity-60"
            >
              {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {analyzing ? 'Analyzing...' : 'Re-Analyze'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-sm font-bold"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export PDF</span>
            </button>
          </div>
        )
      }
    >
      <div className="no-print flex items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#155B36] hover:text-[#78B943]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Projects
        </Link>
        {project && (
          <button
            type="button"
            onClick={() => setApprovalOpen(true)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#103D29] bg-[#EAF5DF] hover:bg-[#dceecb] px-3 py-1.5 rounded-lg"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#155B36]" />
            Final Review & Approve
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState message="Loading project workspace..." />
      ) : error ? (
        <div className="space-y-4">
          <ErrorBanner title="Could not open project" message={error} onRetry={loadProject} />
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-[15px] font-semibold text-[#155B36]"
          >
            Return to Projects
          </button>
        </div>
      ) : project ? (
        <div className="space-y-5 animate-fade-in">
          {/* Tabs */}
          <div className="no-print bg-white rounded-2xl border border-[#155B36]/10 p-1.5 shadow-soft flex overflow-x-auto gap-1">
            {TABS.map(({ id: tabId, label, icon: Icon }) => {
              const badge =
                tabId === 'questions'
                  ? (project.questions || []).filter((q) => q.answerStatus === 'Pending').length
                  : tabId === 'clarifications'
                    ? (project.answers || []).length
                    : tabId === 'collaboration'
                      ? (project.ownerNotifications || []).filter((n) => !n.read).length
                      : tabId === 'validation'
                        ? (project.validation?.conflicts || []).filter((c) => c.resolutionStatus === 'Unresolved').length
                        : null;

              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => switchTab(tabId)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm sm:text-[15px] font-semibold whitespace-nowrap transition-all ${
                    activeTab === tabId
                      ? 'bg-[#103D29] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-[#EAF5DF] hover:text-[#155B36]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                  {badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        activeTab === tabId
                          ? 'bg-[#78B943] text-[#103D29]'
                          : 'bg-[#EAF5DF] text-[#155B36]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'analysis' && (
            <AnalysisView
              project={project}
              onSaveAnalysis={handleSaveAnalysis}
              saving={saving}
            />
          )}

          {activeTab === 'questions' && (
            <QuestionsPanel
              questions={project.questions || []}
              onAddQuestion={handleAddQuestion}
              onUpdateQuestion={handleUpdateQuestion}
              onDeleteQuestion={handleDeleteQuestion}
            />
          )}

          {activeTab === 'clarifications' && (
            <ClarificationsPanel
              questions={project.questions || []}
              answers={project.answers || []}
              onSaveAnswer={handleSaveAnswer}
              onUpdateAnswer={handleUpdateAnswer}
            />
          )}

          {activeTab === 'brief' && (
            <BriefEditor
              project={project}
              onSaveBrief={handleSaveBrief}
              onRegenerateBrief={handleRegenerateBrief}
              onCopyBrief={handleCopyBrief}
              onDownloadPdf={handleDownloadPdf}
              onOpenApproval={() => setApprovalOpen(true)}
              saving={saving}
            />
          )}

          {activeTab === 'deliverables' && (
            <DeliverablesPanel
              deliverables={project.deliverables || []}
              onSaveDeliverables={handleSaveDeliverables}
              saving={saving}
            />
          )}

          {activeTab === 'revisions' && (
            <RevisionHistory
              revisions={revisions}
              onCreateCheckpoint={handleCreateCheckpoint}
              loading={revisionsLoading}
            />
          )}

          {activeTab === 'collaboration' && (
            <ClientCollaborationPanel
              project={project}
              onProjectRefresh={loadProject}
            />
          )}

          {activeTab === 'validation' && (
            <ValidationDashboard
              project={project}
              onProjectRefresh={loadProject}
            />
          )}

          {activeTab === 'scope-changes' && (
            <ScopeChangePanel project={project} />
          )}

          <FinalReviewModal
            open={approvalOpen}
            project={project}
            onClose={() => setApprovalOpen(false)}
            onApprove={handleApprove}
            loading={saving}
          />
        </div>
      ) : null}
    </DashboardLayout>
  );
}
