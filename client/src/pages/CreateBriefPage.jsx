import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Trash2, FileText, Loader2, Lightbulb } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import DatabaseNotice from '../components/DatabaseNotice.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { projectService } from '../services/projectService.js';
import { useToast } from '../context/ToastContext.jsx';
import { PROJECT_CATEGORIES, SAMPLE_CLIENT_REQUEST } from '../utils/constants.js';

export default function CreateBriefPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    projectName: '',
    category: PROJECT_CATEGORIES[1],
    clientName: '',
    description: '',
    originalRequest: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [stepMessage, setStepMessage] = useState('');
  const [error, setError] = useState('');

  const handleLoadSample = () => {
    setForm({
      projectName: 'Clothing Store E-commerce Platform',
      category: 'E-commerce Website',
      clientName: 'Sample Client (Demo Input)',
      description: 'Natural language project request demonstrating evidence-based analysis.',
      originalRequest: SAMPLE_CLIENT_REQUEST,
    });
    setError('');
  };

  const handleClear = () => {
    setForm({
      projectName: '',
      category: PROJECT_CATEGORIES[0],
      clientName: '',
      description: '',
      originalRequest: '',
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (form.projectName.trim().length < 2) {
      setError('Please provide a project name (at least 2 characters).');
      return;
    }
    if (form.originalRequest.trim().length < 15) {
      setError('Please enter at least 15 characters in the Original Client Request.');
      return;
    }

    setSubmitting(true);
    try {
      setStepMessage('Saving original client request securely...');
      const project = await projectService.createProject({
        projectName: form.projectName.trim(),
        category: form.category,
        clientName: form.clientName.trim(),
        description: form.description.trim(),
        originalRequest: form.originalRequest, // preserve exact client text
      });

      setStepMessage('Analyzing requirements & verifying source quotations...');
      const result = await projectService.analyzeProject(project._id);

      if (result.mode === 'gemini') {
        toast.success('Project analyzed with Google Gemini AI!');
      } else {
        toast.info('Analyzed using conservative rule-based fallback mode.');
      }
      navigate(`/projects/${project._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
      setStepMessage('');
    }
  };

  const maxChars = 15000;
  const charCount = form.originalRequest.length;

  return (
    <DashboardLayout
      title="Create New Brief"
      subtitle="Paste the exact client message — Briefify AI preserves every word untouched"
    >
      <div className="max-w-4xl mx-auto space-y-5">
        <DatabaseNotice showAiNotice />
        <ErrorBanner title="Analysis could not be completed" message={error} />

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#155B36]/10 shadow-card p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#103D29]">Client Request Intake</h2>
                <p className="text-sm text-slate-500">
                  We never invent or assume missing client requirements.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF5DF] hover:bg-[#dceecb] text-[#155B36] text-sm font-semibold transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Load Sample Request
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="projectName" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Project Name *
              </label>
              <input
                id="projectName"
                type="text"
                required
                maxLength={150}
                value={form.projectName}
                onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                placeholder="e.g., Urban Thread Clothing Store"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
              />
            </div>

            <div>
              <label htmlFor="category" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Project Category *
              </label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="clientName" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Client Name <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="clientName"
                type="text"
                maxLength={120}
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="e.g., Acme Retail Co."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Short Project Description <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="description"
                type="text"
                maxLength={500}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief internal context for your team"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="originalRequest" className="block text-[15px] font-semibold text-[#103D29]">
                Original Client Request *
              </label>
              <span
                className={`text-sm font-medium ${
                  charCount > maxChars * 0.9 ? 'text-red-600' : 'text-slate-500'
                }`}
              >
                {charCount.toLocaleString()} / {maxChars.toLocaleString()} chars
              </span>
            </div>
            <textarea
              id="originalRequest"
              required
              rows={8}
              maxLength={maxChars}
              value={form.originalRequest}
              onChange={(e) => setForm({ ...form, originalRequest: e.target.value })}
              placeholder='Paste the client’s raw email, WhatsApp message, or discovery notes. Example: "Build a modern e-commerce website for a clothing store. Customers should be able to browse products and add them to a cart. I need it quickly."'
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#F5F6F4]/40 focus:bg-white focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px] leading-relaxed"
            />
            <p className="text-sm text-slate-500 mt-1.5">
              This text is preserved verbatim as the primary source of truth. Every confirmed requirement must quote it accurately.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <span className="text-sm text-slate-500">
              {submitting ? stepMessage : 'Generates Confirmed / Unclear / Missing items, questions & draft brief.'}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-bold transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Project...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#78B943]" />
                  Analyze Project
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
