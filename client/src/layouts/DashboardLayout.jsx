import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  FileBarChart2,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import DatabaseNotice from '../components/DatabaseNotice.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/create-brief', label: 'Create New Brief', icon: FilePlus2 },
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/clarifications', label: 'Clarification Questions', icon: HelpCircle },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout({ children, title, subtitle, actions }) {
  const { user, logout, systemStatus } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#103D29] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
          <Logo light size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-3">
        <Link
          to="/create-brief"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-[#78B943] hover:bg-[#86c651] text-[#103D29] text-[15px] font-bold transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" strokeWidth={2.6} />
          New Brief
        </Link>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-all ${
                isActive
                  ? 'bg-[#155B36] text-white shadow-sm ring-1 ring-[#78B943]/30'
                  : 'text-[#EAF5DF]/75 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <Icon className="w-4.5 h-4.5 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm">
          <div className="flex items-center justify-between text-[#EAF5DF]/80 mb-1">
            <span>AI Engine</span>
            <span className={`w-2 h-2 rounded-full ${systemStatus.geminiConfigured ? 'bg-[#78B943]' : 'bg-amber-400'}`} />
          </div>
          <p className="font-semibold text-white">
            {systemStatus.geminiConfigured ? 'Google Gemini AI' : 'Rule-Based Fallback'}
          </p>
        </div>

        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-full bg-[#78B943]/20 border border-[#78B943]/40 flex items-center justify-center text-[15px] font-bold text-[#EAF5DF] shrink-0">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-white truncate">{user?.name || 'User'}</p>
            <p className="text-sm text-[#EAF5DF]/60 truncate">{user?.email || ''}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3.5 py-2 rounded-xl text-[15px] font-medium text-[#EAF5DF]/80 hover:text-white hover:bg-red-500/20 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6F4] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#103D29]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#155B36]/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#103D29] hover:bg-[#EAF5DF]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="text-lg sm:text-xl font-bold text-[#103D29] truncate">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-slate-500 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-5">
          <div className="no-print">
            <DatabaseNotice />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
