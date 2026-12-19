import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Eye, FileSpreadsheet, Plus } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { SavedReport } from '../../types/crm';
import {
  Modal,
  formatCurrency,
  formatShortDate,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

const GOLD_PALETTE = ['#D4AF37', '#E7C873', '#9B7F29', '#71717A', '#52525B', '#3F3F46'];

const LEAD_GENERATION_SERIES = [
  { week: 'W1 Nov', inbound: 14, outbound: 8 },
  { week: 'W2 Nov', inbound: 18, outbound: 11 },
  { week: 'W3 Nov', inbound: 21, outbound: 9 },
  { week: 'W4 Nov', inbound: 25, outbound: 14 },
  { week: 'W1 Dec', inbound: 29, outbound: 16 },
  { week: 'W2 Dec', inbound: 34, outbound: 19 },
];

export function AnalyticsView() {
  const { leads, deals, stages, team, invoices, savedReports, addSavedReport } = useCRM();
  const [range, setRange] = useState<'30d' | '90d' | 'ytd'>('90d');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [previewReport, setPreviewReport] = useState<SavedReport | null>(null);
  const [repName, setRepName] = useState('');
  const [repMetric, setRepMetric] = useState<SavedReport['metric']>('Revenue');
  const [repCadence, setRepCadence] = useState<SavedReport['cadence']>('Weekly');

  const sourceData = useMemo(() => {
    const map = new Map<string, { source: string; count: number; value: number }>();
    leads.forEach((l) => {
      const curr = map.get(l.source) ?? { source: l.source, count: 0, value: 0 };
      curr.count += 1;
      curr.value += l.estimatedValue;
      map.set(l.source, curr);
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [leads]);

  const teamPerf = useMemo(() => {
    return team.map((member) => {
      const memberDeals = deals.filter((d) => d.ownerId === member.id);
      const openVal = memberDeals.filter((d) => d.status === 'Open').reduce((s, d) => s + d.value, 0);
      const wonVal = memberDeals.filter((d) => d.status === 'Won').reduce((s, d) => s + d.value, 0);
      return {
        name: member.name.split(' ')[0],
        fullName: member.name,
        quota: member.monthlyQuota,
        pipeline: openVal,
        won: wonVal,
      };
    });
  }, [team, deals]);

  const stageFunnel = useMemo(() => {
    return stages.map((s) => ({
      name: s.name,
      value: deals.filter((d) => d.stageId === s.id).reduce((sum, d) => sum + d.value, 0),
    }));
  }, [stages, deals]);

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Category', 'Value'],
      ...deals.map((d) => ['Deal', d.title, String(d.value)]),
      ...leads.map((l) => ['Lead', `${l.name} (${l.source})`, String(l.estimatedValue)]),
      ...invoices.map((i) => ['Invoice', `${i.invoiceNumber} (${i.status})`, String(i.amount)]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novacrm-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalDealValue = deals.reduce((s, d) => s + d.value, 0);
  const avgDealSize = deals.length > 0 ? Math.round(totalDealValue / deals.length) : 0;
  const avgLeadScore =
    leads.length > 0 ? Math.round(leads.reduce((s, l) => s + l.score, 0) / leads.length) : 0;
  const paidRevenue = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.amount, 0);

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repName.trim()) return;
    addSavedReport(repName.trim(), repMetric, repCadence);
    setRepName('');
    setReportModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex items-center gap-1 p-1 bg-[#09090B] border border-white/[0.08] rounded-lg self-start">
          {[
            { id: '30d', label: 'Last 30 Days' },
            { id: '90d', label: 'Quarter to Date' },
            { id: 'ytd', label: 'Year to Date' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id as '30d' | '90d' | 'ytd')}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                range === r.id ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setReportModalOpen(true)} className={secondaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>Custom Report</span>
          </button>
          <button type="button" onClick={exportCsv} className={primaryBtnClass}>
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Average Deal Size</p>
          <p className="text-2xl font-bold text-[#F5F2EB] font-mono-tabular mt-2">{formatCurrency(avgDealSize)}</p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Mean Lead Qualification Score</p>
          <p className="text-2xl font-bold text-[#E7C873] font-mono-tabular mt-2">{avgLeadScore} / 100</p>
        </div>
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <p className="text-xs text-zinc-400">Collected Invoice Revenue</p>
          <p className="text-2xl font-bold text-emerald-400 font-mono-tabular mt-2">
            {formatCurrency(paidRevenue)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#F5F2EB]">Lead Generation Velocity</h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-5">Weekly inbound vs outbound lead acquisition trend</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LEAD_GENERATION_SERIES}>
                <defs>
                  <linearGradient id="leadGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="week" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111115',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F2EB',
                  }}
                />
                <Area type="monotone" dataKey="inbound" name="Inbound Leads" stroke="#D4AF37" fill="url(#leadGold)" strokeWidth={2} />
                <Area type="monotone" dataKey="outbound" name="Outbound Leads" stroke="#71717A" fill="transparent" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#F5F2EB]">Lead Source Revenue Attribution</h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-5">Estimated pipeline potential by acquisition channel</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="source" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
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
                  formatter={(v: unknown) => [formatCurrency(Number(v)), 'Pipeline Potential']}
                />
                <Bar dataKey="value" fill="#D4AF37" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#F5F2EB]">Team Pipeline vs Quota</h3>
          <p className="text-xs text-zinc-400 mt-0.5 mb-5">Individual active pipeline compared to monthly target</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamPerf}>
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
                  formatter={(v: unknown) => formatCurrency(Number(v))}
                />
                <Bar dataKey="pipeline" name="Open Pipeline" fill="#D4AF37" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="quota" name="Monthly Quota" fill="#3F3F46" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stageFunnel} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {stageFunnel.map((_entry, index) => (
                    <Cell key={index} fill={GOLD_PALETTE[index % GOLD_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111115',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F2EB',
                  }}
                  formatter={(v: unknown) => formatCurrency(Number(v))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="sm:col-span-6 space-y-2">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Pipeline Distribution</h3>
            <div className="divide-y divide-white/[0.06] text-xs">
              {stageFunnel.map((s, idx) => (
                <div key={s.name} className="py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px]"
                      style={{ backgroundColor: GOLD_PALETTE[idx % GOLD_PALETTE.length] }}
                    />
                    <span className="text-zinc-200 truncate">{s.name}</span>
                  </div>
                  <span className="font-mono-tabular font-semibold text-[#E7C873]">{formatCurrency(s.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Saved & Scheduled Reports */}
      <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Saved & Scheduled Reports</h3>
            <p className="text-xs text-zinc-400">Preview executive summaries or export workspace datasets.</p>
          </div>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {savedReports.map((rep) => (
            <div key={rep.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <FileSpreadsheet className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-[#F5F2EB] truncate">{rep.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    Focus: {rep.metric} · Cadence: {rep.cadence} · Generated {formatShortDate(rep.lastGenerated)}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setPreviewReport(rep)} className={secondaryBtnClass}>
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Create Custom Report Modal */}
      <Modal open={reportModalOpen} onClose={() => setReportModalOpen(false)} title="Create Custom Report">
        <form onSubmit={handleCreateReport} className="space-y-4">
          <div>
            <label className={labelClass}>Report Name *</label>
            <input
              type="text"
              required
              value={repName}
              onChange={(e) => setRepName(e.target.value)}
              placeholder="e.g. Monthly Board Revenue & Lead Summary"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Primary Metric</label>
              <select
                value={repMetric}
                onChange={(e) => setRepMetric(e.target.value as SavedReport['metric'])}
                className={inputClass}
              >
                <option value="Revenue">Revenue</option>
                <option value="Leads">Leads</option>
                <option value="Pipeline">Pipeline</option>
                <option value="Team">Team</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Schedule Cadence</label>
              <select
                value={repCadence}
                onChange={(e) => setRepCadence(e.target.value as SavedReport['cadence'])}
                className={inputClass}
              >
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="On-Demand">On-Demand</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReportModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Report
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Preview Modal */}
      <Modal
        open={Boolean(previewReport)}
        onClose={() => setPreviewReport(null)}
        title={previewReport?.name || 'Report Preview'}
        subtitle={previewReport ? `${previewReport.metric} · ${previewReport.cadence} Schedule` : undefined}
      >
        {previewReport && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.08]">
                <p className="text-zinc-400">Pipeline Total</p>
                <p className="text-base font-bold text-[#E7C873] font-mono-tabular mt-1">
                  {formatCurrency(totalDealValue)}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.08]">
                <p className="text-zinc-400">Active Leads</p>
                <p className="text-base font-bold text-white font-mono-tabular mt-1">{leads.length}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.08]">
                <p className="text-zinc-400">Paid Revenue</p>
                <p className="text-base font-bold text-emerald-400 font-mono-tabular mt-1">
                  {formatCurrency(paidRevenue)}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={exportCsv} className={secondaryBtnClass}>
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
              <button type="button" onClick={() => setPreviewReport(null)} className={primaryBtnClass}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
