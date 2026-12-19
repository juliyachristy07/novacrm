import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  Cpu,
  FileCheck2,
  GitBranch,
  Kanban,
  Mail,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { AnimatedNumber, LUXURY_EASE, SpotlightCard } from '../ui/MotionPrimitives';

interface LandingPageProps {
  onGetStarted: (prefillEmail?: string) => void;
  onSignIn: () => void;
  onExploreDemo: () => void;
}

const FEATURES = [
  {
    icon: Target,
    title: 'Lead Intelligence & Scoring',
    desc: 'Capture leads from web, LinkedIn, or CSV, score conversion readiness with Gemini AI, and convert qualified prospects in one click.',
  },
  {
    icon: Kanban,
    title: 'Visual Sales Pipeline',
    desc: 'Drag deals across customizable stages with weighted revenue forecasting, probability tracking, and instant stage updates.',
  },
  {
    icon: Bot,
    title: 'AI Revenue Studio',
    desc: 'Generate personalized outreach, summarize client meetings into tasks, and ask natural-language questions across live CRM records.',
  },
  {
    icon: GitBranch,
    title: 'Workflow Automation',
    desc: 'Build trigger-condition-action flows that assign high-value leads, schedule follow-ups, and escalate overdue invoices automatically.',
  },
  {
    icon: FileCheck2,
    title: 'Proposals & Invoicing',
    desc: 'Draft executive proposals, track client views, and convert accepted agreements directly into tracked invoices.',
  },
  {
    icon: BarChart3,
    title: 'Executive Analytics',
    desc: 'Monitor team quotas, acquisition source ROI, and pipeline velocity with exportable CSV and scheduled board reports.',
  },
];

const PIPELINE_COLS = [
  {
    id: 'qualified',
    title: 'Qualified',
    amount: '$102,400',
    cards: [
      { id: 'c1', name: 'Meridian Robotics MSA', company: 'Meridian Robotics', val: '$64,000', owner: 'Marcus Vance' },
      { id: 'c2', name: 'Lumen Cloud Rollout', company: 'Lumen Cloud', val: '$38,400', owner: 'Elena Rostova' },
    ],
  },
  {
    id: 'contact',
    title: 'Discovery',
    amount: '$84,500',
    cards: [
      { id: 'c3', name: 'Willamette Enterprise', company: 'Willamette Co', val: '$42,500', owner: 'Julian Mercer' },
    ],
  },
  {
    id: 'demo',
    title: 'Proposal Sent',
    amount: '$118,000',
    cards: [
      { id: 'c4', name: 'Kestrel Revenue Ops', company: 'Kestrel FinTech', val: '$48,000', owner: 'Marcus Vance' },
      { id: 'c5', name: 'Solstice Health Phase II', company: 'Solstice Health', val: '$70,000', owner: 'Clara Sterling' },
    ],
  },
  {
    id: 'closed',
    title: 'Negotiation',
    amount: '$94,000',
    cards: [
      { id: 'c6', name: 'Veridian Grid Expansion', company: 'Veridian Grid', val: '$54,000', owner: 'Elena Rostova' },
      { id: 'c7', name: 'Apex Advisory Retainer', company: 'Apex Capital', val: '$40,000', owner: 'Marcus Vance' },
    ],
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Since switching to NOVACRM, our close rate improved by 20% and overall admin hours spent has been reduced by 40%.',
    highlight: 'improved by 20%',
    author: 'Jana Hodbodová',
    role: 'Chief Sales Officer, Meridian Logistics',
  },
  {
    quote:
      'If you want to scale and manage your client base effectively, you need a CRM like NOVACRM — disciplined, intelligent, and effortless.',
    highlight: 'scale and manage your client base',
    author: 'Eden Brownlee',
    role: 'Managing Partner, Aurelia Advisory',
  },
  {
    quote:
      'NOVACRM gives our revenue team cleaner pipeline clarity than legacy enterprise CRMs while keeping every rep moving fast.',
    highlight: 'cleaner pipeline clarity',
    author: 'Oliver Lee',
    role: 'VP of Sales, Horizon Systems',
  },
];

const PRICING_TIERS = [
  {
    name: 'Starter',
    monthly: 29,
    annual: 24,
    desc: 'For solo founders, independent consultants, and freelancers.',
    featured: false,
    limits: [
      'Up to 1,500 leads & contacts',
      '2 custom sales pipelines',
      '50 AI assistant & email drafts / mo',
      'Proposals, invoices & task calendar',
    ],
  },
  {
    name: 'Growth',
    monthly: 79,
    annual: 64,
    desc: 'For scaling startups and B2B revenue teams.',
    featured: true,
    limits: [
      'Unlimited leads, contacts & companies',
      'Unlimited pipelines & workflow rules',
      '1,000 AI scoring & meeting runs / mo',
      'Team quotas, custom & scheduled reports',
    ],
  },
  {
    name: 'Enterprise',
    monthly: 199,
    annual: 165,
    desc: 'For multi-unit agencies and high-velocity sales organizations.',
    featured: false,
    limits: [
      'Unlimited isolated workspaces',
      'Unlimited AI intelligence & call summaries',
      'Full workspace audit log & RBAC governance',
      'Dedicated onboarding & priority SLA',
    ],
  },
];

const FAQS = [
  {
    q: 'How fast can my team set up a NOVACRM workspace?',
    a: 'You can launch a tailored workspace in under two minutes: set your currency and timezone, invite teammates, and import existing leads via CSV.',
  },
  {
    q: 'Are workspaces isolated for different businesses or teams?',
    a: 'Yes. Every workspace maintains its own leads, contacts, custom pipeline stages, automations, invoices, and team roles, switchable anytime.',
  },
  {
    q: 'How does the built-in AI work with our customer data?',
    a: 'NOVACRM uses Gemini intelligence inside your active workspace context to score leads, draft outreach, and summarize meetings—always requiring your confirmation before saving changes.',
  },
  {
    q: 'Can I customize deal stages and convert proposals to invoices?',
    a: 'Yes. Drag deals across custom pipeline stages, add custom CRM fields, and convert accepted proposals into tracked invoices in one click.',
  },
];

export function LandingPage({ onGetStarted, onSignIn, onExploreDemo }: LandingPageProps) {
  const [heroEmail, setHeroEmail] = useState('');
  const [movingStageIdx, setMovingStageIdx] = useState<1 | 2>(1);
  const [activeAiPreview, setActiveAiPreview] = useState<'briefing' | 'scoring' | 'email'>('briefing');
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Smooth stage glide inside the interactive pipeline preview
  useEffect(() => {
    const id = window.setInterval(() => {
      setMovingStageIdx((prev) => (prev === 1 ? 2 : 1));
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const currentTestimonial = TESTIMONIALS[testimonialIdx];

  return (
    <div className="min-h-screen bg-[#090909] luxury-canvas-grid text-white overflow-x-clip">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#292929] bg-[#090909]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" stroke="#D4AF37" strokeWidth="1.5" />
              <path
                d="M7.5 16.5V7.5L16.5 16.5V7.5"
                stroke="#F5D76E"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-base font-bold tracking-[0.08em] text-white">NOVACRM</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#A1A1AA]">
            <a href="#features" className="hover:text-[#F5D76E] transition-colors">
              Features
            </a>
            <a href="#pipeline" className="hover:text-[#F5D76E] transition-colors">
              Pipeline & AI
            </a>
            <a href="#workflow" className="hover:text-[#F5D76E] transition-colors">
              Workflow
            </a>
            <a href="#pricing" className="hover:text-[#F5D76E] transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#F5D76E] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onGetStarted(heroEmail.trim())}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(212,175,55,0.25)] cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-[#D4AF37]/[0.08] blur-[120px]"
        />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: LUXURY_EASE }}
              className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D4AF37] mb-4"
            >
              AI-Powered Customer Relationship Platform
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: LUXURY_EASE }}
              className="font-display text-4xl sm:text-5xl lg:text-[62px] font-bold tracking-[-0.03em] leading-[1.05] text-white"
            >
              Manage Relationships.{' '}
              <span className="bg-gradient-to-r from-[#C9A227] via-[#F5D76E] to-[#D4AF37] bg-clip-text text-transparent">
                Accelerate Growth.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: LUXURY_EASE }}
              className="mt-6 text-sm sm:text-base text-[#A1A1AA] max-w-2xl mx-auto leading-relaxed"
            >
              Replace scattered spreadsheets and manual follow-ups with one intelligent workspace. Track leads,
              visual deal pipelines, proposals, invoices, and Gemini AI insights in one unified platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: LUXURY_EASE }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onGetStarted(heroEmail.trim());
                }}
                className="flex w-full sm:w-auto items-center bg-[#111111] border border-[#292929] focus-within:border-[#D4AF37]/70 rounded-xl p-1.5 shadow-xl"
              >
                <input
                  type="email"
                  value={heroEmail}
                  onChange={(e) => setHeroEmail(e.target.value)}
                  placeholder="Enter work email..."
                  className="bg-transparent px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none w-full sm:w-56"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              <button
                type="button"
                onClick={onExploreDemo}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-[#292929] bg-[#171717] hover:border-[#D4AF37]/50 text-xs font-semibold text-white hover:text-[#F5D76E] transition-colors cursor-pointer"
              >
                <span>Explore Live Demo</span>
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              </button>
            </motion.div>
          </div>

          {/* Interactive Animated Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.3, ease: LUXURY_EASE }}
            className="mt-14 rounded-2xl bg-[#111111] border border-[#292929] shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Preview Window Chrome */}
            <div className="px-5 py-3.5 border-b border-[#292929] bg-[#0D0D0D] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                <span className="ml-3 text-[11px] font-mono-tabular text-[#A1A1AA]">
                  Aurelia Executive Advisory · Live Workspace Preview
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                {(['briefing', 'scoring', 'email'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveAiPreview(tab)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      activeAiPreview === tab
                        ? 'bg-[#D4AF37] text-[#090909] font-semibold'
                        : 'text-[#A1A1AA] hover:text-white bg-[#171717]'
                    }`}
                  >
                    {tab === 'briefing' ? 'AI Briefing' : tab === 'scoring' ? 'Lead Score' : 'Email Studio'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left KPIs + Velocity Bars */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#171717] border border-[#292929]">
                    <p className="text-[11px] text-[#A1A1AA]">Open Pipeline</p>
                    <p className="mt-1.5 text-lg sm:text-xl font-bold text-white font-mono-tabular">$312,500</p>
                    <p className="text-[11px] text-[#F5D76E] mt-1 font-mono-tabular">+18.4% MoM</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#171717] border border-[#292929]">
                    <p className="text-[11px] text-[#A1A1AA]">Closed Won</p>
                    <p className="mt-1.5 text-lg sm:text-xl font-bold text-white font-mono-tabular">$112,500</p>
                    <p className="text-[11px] text-[#22C55E] mt-1 font-mono-tabular">+23.4% vs prior</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#171717] border border-[#292929]">
                    <p className="text-[11px] text-[#A1A1AA]">Win Rate</p>
                    <p className="mt-1.5 text-lg sm:text-xl font-bold text-[#F5D76E] font-mono-tabular">68%</p>
                    <p className="text-[11px] text-[#A1A1AA] mt-1">14 active deals</p>
                  </div>
                </div>

                {/* Animated Gold Revenue Bars */}
                <div className="p-4 rounded-xl bg-[#171717] border border-[#292929]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-white">6-Month Revenue Velocity</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#F5D76E] font-mono-tabular">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>$112.5k Dec Run Rate</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-2.5 items-end h-28 pt-2">
                    {[
                      { m: 'Jul', h: 42 },
                      { m: 'Aug', h: 52 },
                      { m: 'Sep', h: 61 },
                      { m: 'Oct', h: 70 },
                      { m: 'Nov', h: 83 },
                      { m: 'Dec', h: 100 },
                    ].map((bar, idx) => (
                      <div key={bar.m} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${bar.h}%` }}
                          transition={{ duration: 0.7, delay: 0.35 + idx * 0.08, ease: LUXURY_EASE }}
                          className={`w-full rounded-t-md ${
                            idx === 5
                              ? 'bg-gradient-to-t from-[#8F7426] via-[#D4AF37] to-[#F5D76E]'
                              : 'bg-[#1D1D1D] border border-[#292929] hover:border-[#D4AF37]/50 transition-colors'
                          }`}
                        />
                        <span className="text-[10px] font-mono-tabular text-[#A1A1AA]">{bar.m}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Interactive AI Studio Panel */}
              <div className="lg:col-span-5 rounded-xl bg-[#171717] border border-[#D4AF37]/30 p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between pb-3 border-b border-[#292929]">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#D4AF37]/15 text-[#F5D76E]">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-white">NOVACRM AI Copilot</span>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-[#D4AF37]">Live Grounding</span>
                </div>

                <AnimatePresence mode="wait">
                  {activeAiPreview === 'briefing' && (
                    <motion.div
                      key="briefing"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="py-4 space-y-3 text-xs"
                    >
                      <p className="text-[#F5D76E] font-semibold">Executive Daily Focus</p>
                      <div className="p-3 rounded-lg bg-[#111111] border border-[#292929] space-y-1.5">
                        <p className="text-white font-medium">01. Finalize Meridian Robotics MSA ($64,000)</p>
                        <p className="text-[#A1A1AA]">Legal redlines cleared; send signature package today.</p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#111111] border border-[#292929] space-y-1.5">
                        <p className="text-white font-medium">02. Follow up with Kestrel FinTech ($48,000)</p>
                        <p className="text-[#A1A1AA]">Proposal viewed 3× by Nadia Al-Mansoor in the last 24h.</p>
                      </div>
                    </motion.div>
                  )}

                  {activeAiPreview === 'scoring' && (
                    <motion.div
                      key="scoring"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="py-4 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">Sophia Laurent · Horizon Labs</span>
                        <span className="font-mono-tabular font-bold text-[#F5D76E]">92 / 100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#090909] overflow-hidden">
                        <div className="h-full w-[92%] bg-gradient-to-r from-[#8F7426] via-[#D4AF37] to-[#F5D76E]" />
                      </div>
                      <p className="text-[#A1A1AA] leading-relaxed">
                        Executive budget authority verified ($45k ARR). High urgency signal from Q1 infrastructure timeline.
                      </p>
                    </motion.div>
                  )}

                  {activeAiPreview === 'email' && (
                    <motion.div
                      key="email"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="py-4 space-y-2.5 text-xs"
                    >
                      <p className="text-[#F5D76E] font-medium flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" />
                        <span>Subject: Meridian MSA & Jan 6 Onboarding Plan</span>
                      </p>
                      <p className="p-3 rounded-lg bg-[#111111] border border-[#292929] text-[#A1A1AA] leading-relaxed">
                        Hi Elena — attached is the finalized commercial schedule reflecting your Q1 rollout milestones.
                        Shall we lock Tuesday at 10:00 AM for kickoff?
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={onExploreDemo}
                  className="w-full py-2.5 rounded-lg bg-[#1D1D1D] border border-[#292929] hover:border-[#D4AF37]/50 text-xs font-medium text-white hover:text-[#F5D76E] transition-colors cursor-pointer"
                >
                  Open Interactive CRM Workspace →
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Metrics Strip */}
      <section className="border-y border-[#292929] bg-[#111111]/70 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-3xl font-bold font-mono-tabular text-[#F5D76E]">
              <AnimatedNumber value={38} format="percent" />
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Faster Deal Velocity</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono-tabular text-white">4.6x</p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Clearer Forecast Accuracy</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono-tabular text-[#F5D76E]">
              <AnimatedNumber value={12} suffix=" hrs" />
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Saved Per Rep Weekly</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono-tabular text-white">29</p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Integrated CRM Modules</p>
          </div>
        </div>
      </section>

      {/* 4. Features Bento Section */}
      <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Unified Platform</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              Everything your revenue team needs, built into one dark-gold command center.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <SpotlightCard key={feat.title} delay={idx * 0.05} className="p-6">
                  <div className="w-10 h-10 rounded-lg bg-[#1D1D1D] border border-[#D4AF37]/30 flex items-center justify-center text-[#F5D76E] mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{feat.desc}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Animated Pipeline Showcase */}
      <section id="pipeline" className="py-20 bg-[#111111] border-y border-[#292929] px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Sales Pipeline</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
                Customize stages. Watch deals advance cleanly.
              </h2>
            </div>
            <button
              type="button"
              onClick={onExploreDemo}
              className="self-start md:self-auto px-4 py-2 rounded-lg border border-[#292929] bg-[#171717] hover:border-[#D4AF37]/50 text-xs font-medium text-[#F5D76E] cursor-pointer"
            >
              Try Interactive Board →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {PIPELINE_COLS.map((col, colIdx) => (
              <div
                key={col.id}
                className="rounded-xl bg-[#0D0D0D] border border-[#292929] p-4 flex flex-col gap-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#292929]">
                  <span className="text-xs font-semibold text-white">{col.title}</span>
                  <span className="text-[11px] font-mono-tabular text-[#D4AF37]">{col.amount}</span>
                </div>

                {col.cards.map((card) => (
                  <div
                    key={card.id}
                    className="p-3.5 rounded-lg bg-[#171717] border border-[#292929] hover:border-[#D4AF37]/40 transition-colors space-y-1.5"
                  >
                    <p className="text-xs font-semibold text-white">{card.name}</p>
                    <p className="text-[11px] text-[#A1A1AA]">{card.company}</p>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="font-mono-tabular font-semibold text-[#F5D76E]">{card.val}</span>
                      <span className="text-zinc-500">{card.owner}</span>
                    </div>
                  </div>
                ))}

                {colIdx === movingStageIdx && (
                  <motion.div
                    layoutId="gold-pipeline-glide-deal"
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className="p-3.5 rounded-lg bg-[#1A160C] border border-[#D4AF37]/60 shadow-[0_8px_28px_rgba(212,175,55,0.18)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#F5D76E]">
                        Advancing Deal
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#D4AF37]">80% prob</span>
                    </div>
                    <p className="text-xs font-semibold text-white">Northstar Logistics Expansion</p>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="font-mono-tabular font-semibold text-[#F5D76E]">$52,000</span>
                      <span className="text-[#A1A1AA]">Marcus Vance</span>
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. 3-Step Workflow Section */}
      <section id="workflow" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Execution Cadence</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              From first touch to paid invoice in three disciplined steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Capture & AI-Score Leads',
                desc: 'Import prospects or add them via plain-English AI Quick Entry. Automatically prioritize high-intent buyers.',
              },
              {
                step: '02',
                title: 'Automate Follow-Ups',
                desc: 'Trigger tasks, meeting summaries, and personalized email drafts without manual copy-pasting.',
              },
              {
                step: '03',
                title: 'Close Deals & Invoice',
                desc: 'Move deals smoothly across custom Kanban stages and convert accepted proposals straight into invoices.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: idx * 0.1, ease: LUXURY_EASE }}
                className="p-6 rounded-xl bg-[#171717] border border-[#292929] space-y-3"
              >
                <span className="font-mono-tabular text-sm font-bold text-[#D4AF37]">{item.step}</span>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Testimonials Carousel */}
      <section className="py-20 bg-[#111111] border-y border-[#292929] px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37] mb-6">Client Outcomes</p>

          <AnimatePresence mode="wait">
            <motion.div
              key={testimonialIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              className="space-y-6"
            >
              <blockquote className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug">
                “{currentTestimonial.quote}”
              </blockquote>
              <div>
                <p className="text-sm font-semibold text-[#F5D76E]">{currentTestimonial.author}</p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">{currentTestimonial.role}</p>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setTestimonialIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
              className="p-2.5 rounded-lg border border-[#292929] bg-[#171717] hover:border-[#D4AF37]/50 text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Previous testimonial"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length)}
              className="p-2.5 rounded-lg border border-[#292929] bg-[#171717] hover:border-[#D4AF37]/50 text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Next testimonial"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 8. Pricing */}
      <section id="pricing" className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Transparent Plans</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
                Scale without per-seat complexity
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#171717] border border-[#292929] self-start">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  !annualBilling ? 'bg-[#D4AF37] text-[#090909] font-semibold' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  annualBilling ? 'bg-[#D4AF37] text-[#090909] font-semibold' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-7 border flex flex-col justify-between ${
                  tier.featured
                    ? 'bg-[#171717] border-[#D4AF37]/60 shadow-[0_0_40px_rgba(212,175,55,0.12)]'
                    : 'bg-[#111111] border-[#292929]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                    {tier.featured && (
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F5D76E]">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-[#A1A1AA]">{tier.desc}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-bold font-mono-tabular text-white">
                      ${annualBilling ? tier.annual : tier.monthly}
                    </span>
                    <span className="text-xs text-[#A1A1AA]">/ user / mo</span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-[#292929] pt-6 text-xs text-zinc-300">
                    {tier.limits.map((lim) => (
                      <li key={lim} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onGetStarted(heroEmail.trim())}
                  className={`mt-8 w-full py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    tier.featured
                      ? 'bg-gradient-to-r from-[#C9A227] via-[#D4AF37] to-[#F5D76E] text-[#090909] hover:brightness-110'
                      : 'bg-[#1D1D1D] border border-[#292929] text-white hover:border-[#D4AF37]/50'
                  }`}
                >
                  Start {tier.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section id="faq" className="py-16 bg-[#111111] border-t border-[#292929] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-[#292929] border border-[#292929] rounded-xl bg-[#090909]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: LUXURY_EASE }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-xs text-[#A1A1AA] leading-relaxed">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="border-t border-[#292929] bg-[#090909] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <span className="font-display text-sm font-bold tracking-[0.08em] text-white">NOVACRM</span>
            <p className="text-xs text-[#A1A1AA] mt-1">Manage Relationships. Accelerate Growth.</p>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#A1A1AA]">
            <button type="button" onClick={onSignIn} className="hover:text-[#F5D76E] cursor-pointer">
              Sign In
            </button>
            <button type="button" onClick={onExploreDemo} className="hover:text-[#F5D76E] cursor-pointer">
              Live Demo
            </button>
            <button type="button" onClick={() => onGetStarted()} className="hover:text-[#F5D76E] cursor-pointer">
              Create Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
