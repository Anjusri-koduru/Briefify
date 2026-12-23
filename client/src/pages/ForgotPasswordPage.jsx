import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Info } from 'lucide-react';
import Logo from '../components/Logo.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F6F4] p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block mb-4">
            <Logo />
          </Link>
          <h1 className="text-2xl font-extrabold text-[#103D29]">Password Recovery</h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Reset access to your Briefify AI workspace account.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-amber-950 text-[15px]">
          <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Demo Limitation Notice</p>
            <p className="text-amber-900 mt-0.5 leading-relaxed">
              An outbound email service (SMTP / SendGrid / Resend) is not configured in this hackathon MVP, so automated password reset emails cannot be sent yet. No fake reset link is generated.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-card border border-[#155B36]/10">
          {submitted ? (
            <div className="text-center space-y-3 py-3">
              <p className="text-[15px] font-semibold text-[#103D29]">
                Request noted for <span className="text-[#155B36]">{email}</span>
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                To enable real password resets, configure an email provider in the backend environment and connect a token-based reset endpoint.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#155B36] hover:text-[#78B943]"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-[15px] font-semibold text-[#103D29] mb-1.5">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#78B943] focus:ring-3 focus:ring-[#78B943]/20 outline-none text-[15px]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-[15px] font-semibold transition-colors"
              >
                Check Recovery Availability
              </button>
              <div className="text-center pt-1">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#155B36] hover:text-[#78B943]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
