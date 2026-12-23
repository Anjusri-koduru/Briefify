import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import DatabaseNotice from '../components/DatabaseNotice.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back to Briefify AI!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F5F6F4]">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#103D29] via-[#155B36] to-[#103D29] text-white">
        <Link to="/">
          <Logo light size="lg" />
        </Link>
        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-extrabold leading-tight">
            Clarity before code. Evidence over assumptions.
          </h2>
          <p className="text-[#EAF5DF]/80 leading-relaxed">
            Access your Briefify AI workspace to analyze client messages, manage clarification questions, track requirement revisions, and export client-ready PDF briefs.
          </p>
        </div>
        <p className="text-[15px] text-[#EAF5DF]/75">Briefify AI • Evidence-Based Project Clarity</p>
      </div>

      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-2">
            <Link to="/">
              <Logo />
            </Link>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#103D29]">Sign in to your account</h1>
            <p className="text-[15px] text-slate-600 mt-1.5">
              Don’t have an account yet?{' '}
              <Link to="/register" className="font-semibold text-[#155B36] hover:text-[#78B943]">
                Create one now
              </Link>
            </p>
          </div>

          <DatabaseNotice />
          <ErrorBanner title="Login failed" message={error} />

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-7 shadow-card border border-[#155B36]/10 space-y-4">
            <div>
              <label htmlFor="email" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@company.com"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px] transition"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-[15px] font-semibold text-[#103D29]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-sm font-semibold text-[#155B36] hover:text-[#78B943]">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px] transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white font-semibold text-[15px] transition-colors disabled:opacity-60 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
