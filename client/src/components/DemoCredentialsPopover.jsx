import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Copy, Check, X, ChevronDown, ArrowRight } from 'lucide-react';
import { copyTextToClipboard } from '../utils/formatters.js';
import { useToast } from '../context/ToastContext.jsx';

const DEMO_EMAIL = 'bala@gmail.com';
const DEMO_PASSWORD = 'asdf@123';

export default function DemoCredentialsPopover() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleCopy = async (value, field, label) => {
    try {
      await copyTextToClipboard(value);
      setCopiedField(field);
      toast.success(`${label} copied to clipboard.`);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}. Please copy it manually.`);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Demo Login Credentials"
        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 sm:px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 cursor-pointer ${
          open
            ? 'bg-[#103D29] text-white border-[#103D29] shadow-sm'
            : 'bg-[#EAF5DF] text-[#103D29] border-[#78B943]/60 hover:bg-[#dceecb] hover:border-[#155B36]/50'
        }`}
      >
        <KeyRound className={`w-4 h-4 shrink-0 ${open ? 'text-[#78B943]' : 'text-[#155B36]'}`} />
        <span className="hidden sm:inline">Demo Login Credentials</span>
        <span className="sm:hidden">Demo Login</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Hackathon Demo Login"
          className="fixed left-4 right-4 top-[80px] sm:fixed sm:left-auto sm:right-6 sm:top-[78px] lg:absolute lg:left-auto lg:right-0 lg:top-full lg:mt-2.5 lg:w-[340px] z-50 rounded-2xl bg-white border border-[#155B36]/20 shadow-2xl p-5 text-[#103D29] animate-slide-up"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#103D29] leading-tight">
                  Hackathon Demo Login
                </h3>
                <p className="text-xs font-medium text-[#155B36]">
                  Evaluator quick access
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#103D29] hover:bg-[#EAF5DF] transition-colors cursor-pointer"
              aria-label="Close demo credentials popup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 py-4">
            <div className="rounded-xl bg-[#F5F6F4] border border-slate-200 p-3">
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#155B36] mb-1">
                Demo Email
              </span>
              <div className="flex items-center justify-between gap-2">
                <code className="text-[14px] font-semibold text-[#103D29] break-all select-all">
                  {DEMO_EMAIL}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(DEMO_EMAIL, 'email', 'Demo email')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    copiedField === 'email'
                      ? 'bg-[#155B36] text-white border-[#155B36]'
                      : 'bg-white text-[#155B36] border-[#155B36]/20 hover:bg-[#EAF5DF]'
                  }`}
                  aria-label="Copy demo email"
                >
                  {copiedField === 'email' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#F5F6F4] border border-slate-200 p-3">
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#155B36] mb-1">
                Demo Password
              </span>
              <div className="flex items-center justify-between gap-2">
                <code className="text-[14px] font-semibold text-[#103D29] break-all select-all">
                  {DEMO_PASSWORD}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(DEMO_PASSWORD, 'password', 'Demo password')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    copiedField === 'password'
                      ? 'bg-[#155B36] text-white border-[#155B36]'
                      : 'bg-white text-[#155B36] border-[#155B36]/20 hover:bg-[#EAF5DF]'
                  }`}
                  aria-label="Copy demo password"
                >
                  {copiedField === 'password' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#EAF5DF]/70 border border-[#78B943]/35 px-3 py-2.5 mb-3">
            <p className="text-[13px] text-[#103D29] leading-snug">
              Use these credentials to explore and test Briefify AI.
            </p>
          </div>

          <Link
            to="/login"
            onClick={() => setOpen(false)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-sm font-semibold transition-colors"
          >
            Go to Login
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
