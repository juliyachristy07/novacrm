import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, CheckCircle2, Clock, Cpu, RefreshCw } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { aiClient, BusinessInsightsResult, DailyBriefingResult } from '../../services/aiClient';
import { NavModule } from '../../types/crm';
import { AnimatedNumber, LUXURY_EASE, SpotlightCard } from '../ui/MotionPrimitives';
import {
  Avatar,
  StatusText,
  formatCurrency,
  formatDateTime,
  formatShortDate,
  secondaryBtnClass,
} from '../ui/Primitives';

const REVENUE_SERIES = [
  { month: 'Jul', revenue: 54000, pipeline: 142000 },
  { month: 'Aug', revenue: 62500, pipeline: 168000 },
  { month: 'Sep', revenue: 71000, pipeline: 195000 },
  { month: 'Oct', revenue: 78500, pipeline: 214000 },
  { month: 'Nov', revenue: 91200, pipeline: 248000 },
  { month: 'Dec', revenue: 112500, pipeline: 312500 },
];

export function DashboardView({ onNavigate }: { onNavigate: (m: NavModule) => void }) {
  const { currentUser, leads, contacts, deals, stages, tasks, activities, invoices, team, toggleTask } = useCRM();

  const [briefing, setBriefing] = useState<DailyBriefingResult | null>(null);
  const [insights, setInsights] = useState<BusinessInsightsResult | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const openDeals = deals.filter((d) => d.status === 'Open');
    const wonDeals = deals.filter((d) => d.status === 'Won');
    const pipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedValue = openDeals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0);
    const wonRevenue = wonDeals.reduce((sum, d) => sum + d.value, 0);
    const paidInvoices = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.amount, 0);
    const qualifiedCount = leads.filter((l) => l.status === 'Qualified' || l.status === 'Proposal' || l.status === 'Converted').length;
    const conversionRate = leads.length > 0 ? Math.round((qualifiedCount / leads.length) * 100) : 0;

    return {
      pipelineValue,
      weightedValue,
      wonRevenue: wonRevenue || paidInvoices,
      activeLeads: leads.filter((l) => l.status !== 'Converted' && l.status !== 'Unqualified').length,
      totalContacts: contacts.length,
      conversionRate,
    };
  }, [deals, leads, contacts, invoices]);

  const stageChartData = useMemo(() => {
    return stages.map((stage) => {
      const stageDeals = deals.filter((d) => d.stageId === stage.id);
      return {
        name: stage.name,
        value: stageDeals.reduce((s, d) => s + d.value, 0),
        count: stageDeals.length,
      };
    });
  }, [stages, deals]);

  const upcomingTasks = useMemo(
    () => tasks.filter((t) => !t.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5),
    [tasks]
  );

  const overdueCount = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate < '2026-12-18').length,
    [tasks]
  );

  const handleRefreshAI = async () => {
    setLoadingAI(true);
    setAiError(null);
    try {
      const [briefRes, insightRes] = await Promise.all([
        aiClient.dailyBriefing({
          userName: currentUser?.name || 'Executive',
          tasks: tasks.slice(0, 10),
          leads: leads.slice(0, 10),
          deals: deals.slice(0, 10),
        }),
        aiClient.businessInsights({
          metrics,
          stageBreakdown: stageChartData,
          leadsBySource: leads.map((l) => ({ source: l.source, status: l.status, value: l.estimatedValue })),
          overdueTasks: overdueCount,
        }),
      ]);
      setBriefing(briefRes);
      setInsights(insightRes);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate live AI insights.');
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SpotlightCard delay={0} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Open Pipeline Value</span>
            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className="text-xs text-[#E7C873] hover:underline inline-flex items-center gap-1"
            >
              <span>Pipeline</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#F5F2EB] font-mono-tabular">
            <AnimatedNumber value={metrics.pipelineValue} format="currency" />
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 font-mono-tabular">
            Weighted forecast: {formatCurrency(metrics.weightedValue)}
          </p>
        </SpotlightCard>

        <SpotlightCard delay={0.05} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Closed Revenue</span>
            <button
              type="button"
              onClick={() => onNavigate('invoices')}
              className="text-xs text-[#E7C873] hover:underline inline-flex items-center gap-1"
            >
              <span>Invoices</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#F5F2EB] font-mono-tabular">
            <AnimatedNumber value={metrics.wonRevenue} format="currency" />
          </p>
          <p className="mt-1.5 text-xs text-emerald-400 font-mono-tabular">+23.4% vs prior 30 days</p>
        </SpotlightCard>

        <SpotlightCard delay={0.1} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Active Leads & Contacts</span>
            <button
              type="button"
              onClick={() => onNavigate('leads')}
              className="text-xs text-[#E7C873] hover:underline inline-flex items-center gap-1"
            >
              <span>Leads</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#F5F2EB] font-mono-tabular">
            <AnimatedNumber value={metrics.activeLeads} />{' '}
            <span className="text-sm font-normal text-zinc-500">/ {metrics.totalContacts} contacts</span>
          </p>
          <p className="mt-1.5 text-xs text-zinc-500">
            {leads.filter((l) => l.priority === 'High').length} high-priority opportunities
          </p>
        </SpotlightCard>

        <SpotlightCard delay={0.15} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Lead Qualification Rate</span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs text-[#E7C873] hover:underline inline-flex items-center gap-1"
            >
              <span>Analytics</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#F5F2EB] font-mono-tabular">
            <AnimatedNumber value={metrics.conversionRate} format="percent" />
          </p>
          <p className="mt-1.5 text-xs text-zinc-500">
            {overdueCount > 0 ? `${overdueCount} overdue follow-up` : 'All follow-ups on schedule'}
          </p>
        </SpotlightCard>
      </section>

      {/* AI Executive Briefing & Business Insights */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.16, ease: LUXURY_EASE }}
        className="relative overflow-hidden bg-[#111115] border border-[#D4AF37]/25 rounded-xl p-6"
      >
        {loadingAI && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#D4AF37]/10 to-transparent animate-gold-shimmer"
          />
        )}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[#D4AF37]/12 border border-[#D4AF37]/30 text-[#E7C873] shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2EB]">
                {briefing?.greeting || `Executive Daily Briefing for ${currentUser?.name}`}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {briefing?.prioritySummary ||
                  `${leads.filter((l) => l.score >= 80).length} high-score leads and ${
                    deals.filter((d) => d.status === 'Open').length
                  } open deals need focus this week. Generate live Gemini insights anytime.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefreshAI}
            disabled={loadingAI}
            className={secondaryBtnClass}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAI ? 'animate-spin' : ''}`} />
            <span>{loadingAI ? 'Analyzing Workspace...' : 'Generate Live AI Briefing'}</span>
          </button>
        </div>

        {aiError && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
            {aiError}
          </div>
        )}

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
          <div>
            <p className="text-xs font-semibold text-[#E7C873] mb-2">Priority Focus</p>
            <ul className="space-y-2 text-xs text-zinc-300 leading-relaxed">
              {(briefing?.topFocus ?? [
                'Finalize Meridian Robotics MSA & $64,000 commercial schedule before Dec 28.',
                'Follow up with Arthur Pendelton (Solstice Health) on January onboarding.',
                'Advance Nadia Al-Mansoor (Kestrel FinTech) from Proposal Sent to Negotiation.',
              ]).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#D4AF37] font-mono-tabular mt-0.5">0{idx + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-amber-400 mb-2">Pipeline Risks</p>
            <ul className="space-y-2 text-xs text-zinc-300 leading-relaxed">
              {(briefing?.risks ?? [
                'INV-2026-1038 ($12,000) for Solstice Health Systems is currently overdue.',
                '1 high-priority follow-up task with Arthur Pendelton passed its due date.',
              ]).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-400 mt-1 w-1.5 h-1.5 rounded-[1px] bg-amber-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-emerald-400 mb-2">Strategic Recommendations</p>
            <ul className="space-y-2 text-xs text-zinc-300 leading-relaxed">
              {(insights?.insights.slice(0, 2).map((i) => `${i.title}: ${i.recommendation}`) ??
                briefing?.quickWins ?? [
                  'Convert qualified lead Priya Subramanian into an active Solstice expansion deal.',
                  'Bundle AI Enablement Workshop ($16.5k) with Veridian Grid Phase II proposal.',
                ]).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-1 w-1.5 h-1.5 rounded-[1px] bg-emerald-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F2EB]">Revenue & Pipeline Velocity</h3>
              <p className="text-xs text-zinc-400 mt-0.5">6-month closed revenue vs active opportunity volume</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#D4AF37]" /> Closed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-zinc-500" /> Pipeline
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE_SERIES} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#71717A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111115',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F2EB',
                  }}
                  formatter={(val: unknown) => [formatCurrency(Number(val)), '']}
                />
                <Area
                  type="monotone"
                  dataKey="pipeline"
                  stroke="#71717A"
                  strokeWidth={1.5}
                  fill="transparent"
                  name="Pipeline"
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#D4AF37"
                  strokeWidth={2}
                  fill="url(#goldFill)"
                  name="Closed Revenue"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="mb-5">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Pipeline by Stage</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Active deal value distributed across stages</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#71717A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111115',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F2EB',
                  }}
                  formatter={(val: unknown) => [formatCurrency(Number(val)), 'Stage Value']}
                />
                <Bar dataKey="value" fill="#D4AF37" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Tasks & Activity Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Upcoming Tasks & Meetings</h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs text-[#E7C873] hover:underline"
            >
              View Calendar
            </button>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {upcomingTasks.length === 0 ? (
              <p className="py-6 text-xs text-zinc-500">No pending tasks scheduled.</p>
            ) : (
              upcomingTasks.map((task) => {
                const assignee = team.find((m) => m.id === task.assigneeId);
                const isOverdue = task.dueDate < '2026-12-18';
                return (
                  <div key={task.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="mt-0.5 text-zinc-500 hover:text-[#D4AF37] transition-colors shrink-0"
                        aria-label="Mark task complete"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F2EB] truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                          <span>{task.type}</span>
                          <span>·</span>
                          <span className={isOverdue ? 'text-rose-400 font-medium' : ''}>
                            {isOverdue ? 'Overdue: ' : ''}
                            {formatShortDate(task.dueDate)} {task.dueTime}
                          </span>
                          {assignee && (
                            <>
                              <span>·</span>
                              <span>{assignee.name}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <StatusText
                      label={task.priority}
                      tone={task.priority === 'High' ? 'crimson' : task.priority === 'Medium' ? 'amber' : 'neutral'}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Recent Workspace Activity</h3>
            <span className="text-xs text-zinc-500">{activities.length} logged</span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {activities.slice(0, 5).map((act) => {
              const author = team.find((m) => m.id === act.authorId);
              return (
                <div key={act.id} className="py-3 flex items-start gap-3">
                  <Avatar src={author?.avatar} name={author?.name || 'Team'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-zinc-200 leading-relaxed">{act.summary}</p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                      <span>{author?.name || 'System'}</span>
                      <span>·</span>
                      <span>{act.kind}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Clock className="w-3 h-3" />
                        {formatDateTime(act.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      {/* Recent Leads, Lead Velocity & Team Quota Performance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F2EB]">Recent Leads</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Highest-intent incoming prospects</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leads')}
              className="text-xs text-[#E7C873] hover:underline"
            >
              All Leads
            </button>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {leads.slice(0, 4).map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#F5F2EB] truncate">{l.name}</p>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {l.companyName} · {l.source}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-tabular font-semibold text-[#E7C873]">{l.score} pts</p>
                  <p className="text-[11px] text-zinc-400 font-mono-tabular">{formatCurrency(l.estimatedValue)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F2EB]">Team Pipeline & Quota Performance</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Open deal coverage against monthly revenue targets</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="text-xs text-[#E7C873] hover:underline"
            >
              Team View
            </button>
          </div>
          <div className="space-y-3.5">
            {team.slice(0, 4).map((member) => {
              const memberPipeline = deals
                .filter((d) => d.ownerId === member.id && d.status !== 'Lost')
                .reduce((s, d) => s + d.value, 0);
              const pct = member.monthlyQuota > 0 ? Math.min(100, Math.round((memberPipeline / member.monthlyQuota) * 100)) : 0;
              return (
                <div key={member.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Avatar src={member.avatar} name={member.name} size="sm" />
                      <div>
                        <span className="font-medium text-[#F5F2EB]">{member.name}</span>
                        <span className="ml-2 text-[11px] text-zinc-500">{member.role}</span>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-zinc-300">
                      {formatCurrency(memberPipeline)} / {formatCurrency(member.monthlyQuota)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8F7426] via-[#D4AF37] to-[#E7C873]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
