import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  FileText,
  HelpCircle,
  History,
  ShieldCheck,
  FileDown,
  Quote,
  Layers,
  MessageSquareText,
  Target,
  FileCheck2,
  Cpu,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout.jsx';

const FEATURES = [
  {
    icon: Quote,
    title: 'Evidence-Backed Extraction',
    description:
      'Every confirmed or unclear requirement links directly to the exact quotation in the client’s original message.',
  },
  {
    icon: Sparkles,
    title: 'Vague Word Detection',
    description:
      'Spot ambiguous phrases like “modern”, “fast”, or “quickly” in context before they become costly misunderstandings.',
  },
  {
    icon: HelpCircle,
    title: 'Prioritized Questions',
    description:
      'Generate High, Medium, and Low priority clarification questions solely for unclear and missing decisions.',
  },
  {
    icon: FileText,
    title: 'Editable Project Brief',
    description:
      'Build a structured Project Requirements Document that cleanly separates confirmed facts from suggestions.',
  },
  {
    icon: History,
    title: 'Revision Tracking',
    description:
      'Save snapshots whenever scope evolves, compare previous vs. current versions, and preserve approved milestones.',
  },
  {
    icon: FileDown,
    title: 'Professional PDF Export',
    description:
      'Export branded, multi-page PDF briefs complete with tables, source evidence, answers, and page numbers.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Paste Client Request',
    description: 'Enter the raw natural-language message from email, chat, or discovery notes—preserved verbatim.',
  },
  {
    step: '02',
    title: 'Analyze with Evidence',
    description: 'Classify every detail as Confirmed, Unclear, or Missing without inventing requirements.',
  },
  {
    step: '03',
    title: 'Clarify & Record Answers',
    description: 'Send prioritized questions to your client and save their exact answers as new evidence.',
  },
  {
    step: '04',
    title: 'Review, Approve & Export',
    description: 'Track revisions, acknowledge open items, approve with confidence, and download a polished PDF.',
  },
];

const ABOUT_PILLARS = [
  {
    icon: Target,
    title: 'Purpose-Built for Clarity',
    description:
      'Helps teams eliminate ambiguity at project kickoff by converting unstructured messages into actionable requirement documents.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Evidence Policy',
    description:
      'Confirmed items require verbatim source evidence. Unresolved gaps stay visibly flagged as Unclear or Missing until clarified.',
  },
  {
    icon: Cpu,
    title: 'AI-Assisted + Safe Fallback',
    description:
      'Uses Google Gemini API server-side for deep structured analysis, with a transparent conservative rule-based backup when unavailable.',
  },
  {
    icon: FileCheck2,
    title: 'Ready for Client Sign-Off',
    description:
      'Includes editable PRDs, deliverables checklists, revision comparisons, human-reviewed approval, and branded PDF exports.',
  },
];

export default function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-[#103D29] via-[#155B36] to-[#103D29] text-white"
      >
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#78B943] blur-3xl" />
          <div className="absolute bottom-0 left-10 w-80 h-80 rounded-full bg-[#EAF5DF] blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-[#78B943]/45 text-[#EAF5DF] text-sm font-semibold">
              <ShieldCheck className="w-4.5 h-4.5 text-[#78B943] shrink-0" />
              Evidence-First Requirement Analysis
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08]">
              Turn Simple Ideas Into{' '}
              <span className="text-[#78B943]">Clear Project Plans.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#EAF5DF]/90 max-w-xl leading-relaxed">
              Stop guessing what clients mean. Transform vague project requests into structured, evidence-based requirements before development begins.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#78B943] hover:bg-[#86c651] text-[#103D29] font-bold text-base transition-all shadow-lg shadow-black/20"
              >
                Start Your First Brief
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-base transition-colors"
              >
                Explore How It Works
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm text-[#EAF5DF]/85 font-medium">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#78B943]" /> Verbatim Quotes
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#78B943]" /> Revision Tracking
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-[#78B943]" /> PDF Export
              </span>
            </div>
          </div>

          {/* Right Column: Clean 3-Stage Visual Workflow */}
          <div className="lg:col-span-6 animate-fade-in">
            <div className="max-w-lg mx-auto lg:ml-auto lg:mr-0 rounded-3xl bg-white/[0.08] backdrop-blur-sm border border-white/15 p-5 sm:p-6 shadow-2xl space-y-3">
              {/* Stage 1: Client Request */}
              <div className="rounded-2xl bg-white text-[#103D29] p-4 sm:p-5 shadow-md flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5.5 h-5.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold uppercase tracking-wide text-[#155B36]">
                      1. Client Request
                    </p>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F6F4] text-slate-600">
                      Input
                    </span>
                  </div>
                  <p className="text-[15px] text-slate-700 mt-1 leading-snug">
                    Raw client message preserved verbatim as the source of truth.
                  </p>
                </div>
              </div>

              <div className="flex justify-center">
                <span className="w-8 h-8 rounded-full bg-[#78B943] text-[#103D29] flex items-center justify-center shadow">
                  <ArrowDown className="w-4 h-4" strokeWidth={2.8} />
                </span>
              </div>

              {/* Stage 2: AI Requirement Analysis */}
              <div className="rounded-2xl bg-white text-[#103D29] p-4 sm:p-5 shadow-md space-y-3.5">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#103D29] text-[#78B943] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5.5 h-5.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold uppercase tracking-wide text-[#155B36]">
                        2. AI Requirement Analysis
                      </p>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF5DF] text-[#155B36]">
                        Verified
                      </span>
                    </div>
                    <p className="text-[15px] text-slate-700 mt-0.5 leading-snug">
                      Every requirement classified without assumptions.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-2 py-2.5">
                    <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white mb-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-sm font-bold text-emerald-900">Confirmed</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-2 py-2.5">
                    <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-sm font-bold text-amber-900">Unclear</p>
                  </div>
                  <div className="rounded-xl bg-red-50 border border-red-200 px-2 py-2.5">
                    <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-600 text-white mb-1">
                      <XCircle className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-sm font-bold text-red-900">Missing</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <span className="w-8 h-8 rounded-full bg-[#78B943] text-[#103D29] flex items-center justify-center shadow">
                  <ArrowDown className="w-4 h-4" strokeWidth={2.8} />
                </span>
              </div>

              {/* Stage 3: Structured Project Brief */}
              <div className="rounded-2xl bg-white text-[#103D29] p-4 sm:p-5 shadow-md flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5.5 h-5.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold uppercase tracking-wide text-[#155B36]">
                      3. Structured Project Brief
                    </p>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#155B36] text-white">
                      PDF Ready
                    </span>
                  </div>
                  <p className="text-[15px] text-slate-700 mt-1 leading-snug">
                    Editable brief, clarification questions, deliverables & versions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Requirement Status Cards */}
      <section className="py-20 bg-[#F5F6F4] border-b border-[#155B36]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-[#155B36] bg-[#EAF5DF] px-4 py-1.5 rounded-full mb-3">
              Strict Classification System
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#103D29]">
              Every Requirement Has a Clear Status
            </h2>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              Briefify AI refuses to blur facts with assumptions. Every item is explicitly categorized before development begins.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white border-t-4 border-emerald-600 p-7 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#103D29] mb-2">Confirmed</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">
                Explicitly requested by the client and verified against an exact quotation from the original request or recorded client answer.
              </p>
            </div>

            <div className="rounded-2xl bg-white border-t-4 border-amber-500 p-7 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#103D29] mb-2">Unclear</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">
                Mentioned in the request but lacks measurable detail—such as “modern”, “fast”, or “add to cart” without checkout specifications.
              </p>
            </div>

            <div className="rounded-2xl bg-white border-t-4 border-red-500 p-7 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
                <XCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#103D29] mb-2">Missing</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">
                Critical project decisions not mentioned at all—like user roles, authentication, payment methods, content ownership, budget, or deadline.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-[#155B36] bg-[#EAF5DF] px-4 py-1.5 rounded-full mb-3">
              Platform Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#103D29]">
              Everything Needed for Requirement Clarity
            </h2>
            <p className="text-base text-slate-600 mt-3 leading-relaxed">
              From raw client discovery messages to an approved, version-tracked PDF specification.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-[#155B36]/10 bg-[#F5F6F4]/60 hover:bg-white hover:border-[#78B943]/50 p-7 transition-all shadow-soft hover:shadow-card"
              >
                <div className="w-12 h-12 rounded-xl bg-[#EAF5DF] text-[#155B36] group-hover:bg-[#78B943] group-hover:text-[#103D29] flex items-center justify-center transition-colors mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#103D29] mb-2">{title}</h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Preview */}
      <section id="how-it-works" className="py-20 bg-[#EAF5DF]/60 border-y border-[#78B943]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-[#155B36] bg-white px-4 py-1.5 rounded-full mb-3 border border-[#78B943]/30">
              How It Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#103D29]">
              Four Steps from Vague Message to Approved Brief
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="rounded-2xl bg-white p-7 shadow-soft border border-[#155B36]/10">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#103D29] text-[#78B943] font-extrabold text-base mb-4">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-[#103D29] mb-2">{item.title}</h3>
                <p className="text-[15px] text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <span className="inline-block text-sm font-bold uppercase tracking-wider text-[#155B36] bg-[#EAF5DF] px-4 py-1.5 rounded-full">
              Why Teams Choose Briefify AI
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#103D29] leading-tight">
              Stop Scope Creep Before Writing a Single Line of Code
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Freelancers, agencies, and project managers lose weeks to unstated expectations. Briefify AI gives both client and builder a shared, verifiable document.
            </p>
            <ul className="space-y-3.5 pt-2">
              {[
                'Built for freelancers, product managers, agencies, and development teams',
                'Preserves original client messages untouched as the primary source of truth',
                'Never hides unresolved gaps during final approval',
                'Powered by Google Gemini AI with a transparent conservative fallback mode',
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-[15px] text-[#103D29] font-medium">
                  <CheckCircle2 className="w-5 h-5 text-[#78B943] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#103D29] text-white p-6 space-y-2">
              <Layers className="w-7 h-7 text-[#78B943]" />
              <p className="text-xl font-bold">13+ Scope Checks</p>
              <p className="text-sm text-[#EAF5DF]/85 leading-relaxed">Auth, roles, payments, timeline, budget, testing, content & maintenance.</p>
            </div>
            <div className="rounded-2xl bg-[#EAF5DF] text-[#103D29] p-6 space-y-2">
              <ShieldCheck className="w-7 h-7 text-[#155B36]" />
              <p className="text-xl font-bold">100% Traceable</p>
              <p className="text-sm text-[#155B36] leading-relaxed">Every confirmed fact traces back to quoted evidence or saved answers.</p>
            </div>
            <div className="rounded-2xl bg-[#F5F6F4] text-[#103D29] p-6 space-y-2 border border-slate-200">
              <History className="w-7 h-7 text-[#155B36]" />
              <p className="text-xl font-bold">Version Snapshots</p>
              <p className="text-sm text-slate-600 leading-relaxed">Inspect added, removed, and modified requirements across revisions.</p>
            </div>
            <div className="rounded-2xl bg-[#155B36] text-white p-6 space-y-2">
              <FileDown className="w-7 h-7 text-[#78B943]" />
              <p className="text-xl font-bold">Ready-to-Send PDF</p>
              <p className="text-sm text-[#EAF5DF]/85 leading-relaxed">One-click client-ready documents with clean tables and page numbers.</p>
            </div>
          </div>
        </div>
      </section>

      {/* About Briefify AI Section (No team/personal details) */}
      <section id="about" className="py-20 bg-[#F5F6F4] border-t border-[#155B36]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-[#155B36]/10 shadow-card p-8 sm:p-12">
            <div className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#155B36] bg-[#EAF5DF] px-4 py-1.5 rounded-full">
                  <FileCheck2 className="w-4 h-4" />
                  About Briefify AI
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#103D29] leading-tight">
                  From Incomplete Requests to{' '}
                  <span className="text-[#155B36]">Verifiable Specifications</span>
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Briefify AI is an AI-assisted requirement analysis workspace built to prevent costly misunderstandings before software development begins. Instead of guessing what a client meant, it anchors every confirmed requirement to real evidence, surfaces vague wording, and organizes missing decisions into prioritized clarification questions.
                </p>
                <div className="pt-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#155B36] hover:bg-[#103D29] text-white text-base font-semibold transition-colors shadow-sm"
                  >
                    Launch Workspace
                    <ArrowRight className="w-4.5 h-4.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                {ABOUT_PILLARS.map(({ icon: Icon, title, description }) => (
                  <div
                    key={title}
                    className="rounded-2xl bg-[#F5F6F4] border border-slate-200 p-5 space-y-2.5"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#EAF5DF] text-[#155B36] flex items-center justify-center">
                      <Icon className="w-5.5 h-5.5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#103D29]">{title}</h3>
                    <p className="text-[15px] text-slate-600 leading-relaxed">{description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
