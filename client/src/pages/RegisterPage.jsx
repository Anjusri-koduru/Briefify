import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import DatabaseNotice from '../components/DatabaseNotice.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      setError('Password must be at least 8 characters and contain both letters and numbers.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      toast.success('Account created! Welcome to Briefify AI.');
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
        <div className="max-w-md space-y-5">
          <h2 className="text-3xl font-extrabold leading-tight">
            Build your private Project Clarity Workspace.
          </h2>
          <ul className="space-y-3 text-[15px] text-[#EAF5DF]/85">
            {[
              'Your projects and client messages stay private to your account',
              'Structured Confirmed / Unclear / Missing requirement breakdowns',
              'Versioned Project Requirements Documents with PDF export',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#78B943] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-[#EAF5DF]/60">Briefify AI • From Simple Ideas to Complete Project Requirements</p>
      </div>

      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-2">
            <Link to="/">
              <Logo />
            </Link>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#103D29]">Create your account</h1>
            <p className="text-[15px] text-slate-600 mt-1.5">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#155B36] hover:text-[#78B943]">
                Sign in here
              </Link>
            </p>
          </div>

          <DatabaseNotice />
          <ErrorBanner title="Registration failed" message={error} />

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 sm:p-7 shadow-card border border-[#155B36]/10 space-y-4">
            <div>
              <label htmlFor="name" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px] transition"
                  required
                />
              </div>
            </div>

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
              <label htmlFor="password" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 8 characters with letters & numbers"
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

            <div>
              <label htmlFor="confirmPassword" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter your password"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px] transition"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#78B943] hover:bg-[#67a336] text-[#103D29] font-bold text-[15px] transition-colors disabled:opacity-60 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Get Started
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
