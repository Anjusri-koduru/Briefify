import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import DemoCredentialsPopover from '../components/DemoCredentialsPopover.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '/#home' },
  { id: 'features', label: 'Features', href: '/#features' },
  { id: 'how-it-works', label: 'How It Works', href: '/#how-it-works' },
  { id: 'about', label: 'About', href: '/#about' },
];

export default function PublicLayout({ children }) {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = (id) => {
    setActiveSection(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#103D29]">
      <header className="sticky top-0 z-40 bg-white border-b border-[#155B36]/15 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-3 xl:gap-6">
          <Link to="/" onClick={() => setActiveSection('home')} className="shrink-0">
            <Logo />
          </Link>

          <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-1.5">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => handleNavClick(link.id)}
                  className={`relative whitespace-nowrap px-3.5 py-2 rounded-xl text-[15px] font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-[#EAF5DF] text-[#103D29] ring-1 ring-[#78B943]/40'
                      : 'text-[#155B36] hover:text-[#103D29] hover:bg-[#EAF5DF]/70'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute left-3.5 right-3.5 -bottom-[1px] h-[2.5px] rounded-full bg-[#78B943]" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <DemoCredentialsPopover />

            <div className="hidden xl:flex items-center gap-2.5 shrink-0">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="whitespace-nowrap px-4 py-2 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-semibold transition-colors shadow-sm"
                >
                  Go to Workspace
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="whitespace-nowrap px-4 py-2 rounded-xl text-[15px] font-semibold text-[#103D29] border border-[#155B36]/20 hover:bg-[#EAF5DF] hover:border-[#155B36]/40 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="whitespace-nowrap px-4 py-2 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] text-[15px] font-bold transition-colors shadow-sm"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden p-2 rounded-xl text-[#103D29] hover:bg-[#EAF5DF] transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="xl:hidden border-t border-[#155B36]/15 bg-white px-4 py-4 space-y-2 shadow-lg animate-fade-in">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => handleNavClick(link.id)}
                  className={`block px-4 py-2.5 rounded-xl text-base font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#EAF5DF] text-[#103D29]'
                      : 'text-[#155B36] hover:bg-[#EAF5DF]/60'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <div className="pt-3 mt-2 border-t border-slate-100 flex gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-xl bg-[#155B36] text-white text-[15px] font-semibold"
                >
                  Workspace
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl border border-[#155B36]/25 text-[#103D29] text-[15px] font-semibold"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl bg-[#78B943] text-[#103D29] text-[15px] font-bold"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#103D29] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/10">
            <div>
              <Logo light />
              <p className="text-[15px] text-[#EAF5DF]/85 mt-3 max-w-xs leading-relaxed">
                From Simple Ideas to Complete Project Requirements. Evidence-based project clarity for freelancers, product managers, and development teams.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#78B943] uppercase tracking-wider mb-3">
                Navigation
              </h4>
              <ul className="space-y-2.5 text-[15px] text-[#EAF5DF]/85">
                <li><a href="/#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="/#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="/#about" className="hover:text-white transition-colors">About Briefify AI</a></li>
                <li><Link to="/register" className="hover:text-white transition-colors">Create Workspace</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#78B943] uppercase tracking-wider mb-3">
                Core Principle
              </h4>
              <p className="text-[15px] text-[#EAF5DF]/85 leading-relaxed">
                Never invent or assume client requirements. Every confirmed statement links directly to verifiable source evidence.
              </p>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#EAF5DF]/70">
            <p>© {new Date().getFullYear()} Briefify AI. All rights reserved.</p>
            <p>Project Clarity Workspace</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
