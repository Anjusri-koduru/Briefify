import React, { useState } from 'react';
import { User, Database, Sparkles, Save, RefreshCw, ShieldCheck, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';
import { useToast } from '../context/ToastContext.jsx';

export default function SettingsPage() {
  const { user, updateUser, logout, systemStatus, refreshSystemStatus } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const updated = await authService.updateProfile({ name: name.trim() });
      updateUser(updated);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage your account preferences, security, and integration status"
    >
      <div className="max-w-3xl space-y-6">
        {/* Account Preferences */}
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-[#155B36]/10 p-6 sm:p-7 shadow-soft space-y-5"
        >
          <div className="flex items-center gap-2.5 text-lg font-bold text-[#103D29]">
            <User className="w-5.5 h-5.5 text-[#155B36]" />
            Account Preferences
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#103D29] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#103D29] mb-1.5">
                Account Email
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-[15px] cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold disabled:opacity-60 transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* System & Integration Status */}
        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 sm:p-7 shadow-soft space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#103D29]">System & Integration Status</h2>
            <button
              type="button"
              onClick={refreshSystemStatus}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-[#EAF5DF] text-sm font-semibold text-[#155B36] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Status
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-[#F5F6F4] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[15px] font-bold text-[#103D29]">
                  <Database className="w-4.5 h-4.5 text-[#155B36]" />
                  MongoDB Atlas
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    systemStatus.databaseConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {systemStatus.databaseConnected ? 'Connected' : 'Not Connected'}
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {systemStatus.databaseConnected
                  ? 'Database connection is healthy and storing your workspace records securely.'
                  : systemStatus.databaseMessage || 'Set MONGODB_URI in server/.env and restart the backend.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F5F6F4] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[15px] font-bold text-[#103D29]">
                  <Sparkles className="w-4.5 h-4.5 text-[#155B36]" />
                  Google Gemini API
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    systemStatus.geminiConfigured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {systemStatus.geminiConfigured ? 'Configured' : 'Fallback Mode'}
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {systemStatus.geminiConfigured
                  ? `Server-side Gemini integration is enabled (${systemStatus.aiModel || 'gemini-3.8-flash'}). API keys are never exposed to the browser.`
                  : 'GEMINI_API_KEY is empty in server/.env. Conservative rule-based extraction is active.'}
              </p>
            </div>
          </div>
        </div>

        {/* Security & Session */}
        <div className="bg-white rounded-2xl border border-[#155B36]/10 p-6 sm:p-7 shadow-soft space-y-4">
          <div className="flex items-center gap-2.5 text-lg font-bold text-[#103D29]">
            <ShieldCheck className="w-5.5 h-5.5 text-[#155B36]" />
            Security & Session
          </div>
          <p className="text-[15px] text-slate-600 leading-relaxed">
            Your workspace is protected with bcrypt password hashing, signed JWT authentication, and strict per-user ownership checks on every project and revision record.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-sm text-slate-600">
              Signed in securely via encrypted bearer token.
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
