import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { aiClient, LeadScoreResult } from '../../services/aiClient';
import { Lead, LeadPriority, LeadSource, LeadStatus } from '../../types/crm';
import {
  EmptyState,
  Modal,
  SlideOver,
  StatusText,
  formatCurrency,
  formatDateTime,
  formatShortDate,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

const STATUSES: LeadStatus[] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Unqualified', 'Converted'];
const SOURCES: LeadSource[] = ['Inbound Web', 'LinkedIn', 'Referral', 'Partner', 'Outbound', 'Conference'];
const PRIORITIES: LeadPriority[] = ['High', 'Medium', 'Low'];
const PAGE_SIZE = 6;

export function LeadsView() {
  const {
    leads,
    companies,
    team,
    activities,
    currentUser,
    addLead,
    importLeads,
    updateLead,
    deleteLead,
    convertLead,
    addActivity,
    addTask,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'score' | 'value' | 'date'>('score');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'Name,Email,Company,Title,Source,EstimatedValue\nClaire Beaumont,claire@lumencloud.io,Lumen Cloud,Head of Revenue,LinkedIn,45000\nDevon Brooks,devon@kinetix.ai,Kinetix AI,VP Operations,Inbound Web,32000'
  );
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    title: '',
    companyName: '',
    source: 'Inbound Web' as LeadSource,
    status: 'New' as LeadStatus,
    priority: 'Medium' as LeadPriority,
    estimatedValue: 25000,
    ownerId: currentUser?.id || '',
    followUpDate: '2026-12-22',
    notes: '',
  });

  // Detail drawer states
  const [noteInput, setNoteInput] = useState('');
  const [aiScoreLoading, setAiScoreLoading] = useState(false);
  const [aiScoreError, setAiScoreError] = useState<string | null>(null);
  const [pendingAiScore, setPendingAiScore] = useState<LeadScoreResult | null>(null);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (statusFilter !== 'All' && l.status !== statusFilter) return false;
        if (priorityFilter !== 'All' && l.priority !== priorityFilter) return false;
        if (
          q &&
          !l.name.toLowerCase().includes(q) &&
          !l.companyName.toLowerCase().includes(q) &&
          !l.email.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'score') return b.score - a.score;
        if (sortBy === 'value') return b.estimatedValue - a.estimatedValue;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [leads, search, statusFilter, priorityFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingLead(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      title: '',
      companyName: '',
      source: 'Inbound Web',
      status: 'New',
      priority: 'Medium',
      estimatedValue: 25000,
      ownerId: currentUser?.id || team[0]?.id || '',
      followUpDate: '2026-12-22',
      notes: '',
    });
    setCreateOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      title: lead.title,
      companyName: lead.companyName,
      source: lead.source,
      status: lead.status,
      priority: lead.priority,
      estimatedValue: lead.estimatedValue,
      ownerId: lead.ownerId,
      followUpDate: lead.followUpDate,
      notes: lead.notes,
    });
    setCreateOpen(true);
  };

  const handleImportCsv = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const startIdx = lines[0].toLowerCase().includes('name') ? 1 : 0;
    const rows = lines.slice(startIdx).map((line) => {
      const [name = 'Imported Prospect', email = '', companyName = 'Independent', title = '', sourceRaw = 'Inbound Web', valRaw = '25000'] =
        line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
      const source: LeadSource = SOURCES.includes(sourceRaw as LeadSource) ? (sourceRaw as LeadSource) : 'Inbound Web';
      const estimatedValue = Number(valRaw.replace(/[^0-9.]/g, '')) || 25000;
      return {
        name,
        email,
        phone: '',
        title,
        companyName,
        source,
        status: 'New' as LeadStatus,
        priority: estimatedValue >= 40000 ? ('High' as LeadPriority) : ('Medium' as LeadPriority),
        score: estimatedValue >= 40000 ? 78 : 64,
        estimatedValue,
        ownerId: currentUser?.id || team[0]?.id || '',
        followUpDate: '2026-12-23',
        notes: 'Imported via CSV batch.',
      };
    });
    const count = importLeads(rows);
    setImportOpen(false);
    setImportNotice(`Imported ${count} leads into your active workspace.`);
    setTimeout(() => setImportNotice(null), 3500);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingLead) {
      updateLead(editingLead.id, form);
    } else {
      addLead({ ...form, score: form.priority === 'High' ? 78 : form.priority === 'Medium' ? 62 : 45 });
    }
    setCreateOpen(false);
  };

  const handleRunAiScore = async (lead: Lead) => {
    setAiScoreLoading(true);
    setAiScoreError(null);
    setPendingAiScore(null);
    try {
      const comp = companies.find((c) => c.id === lead.companyId || c.name === lead.companyName);
      const relActs = activities.filter((a) => a.entityId === lead.id);
      const result = await aiClient.scoreLead(lead, comp, relActs);
      setPendingAiScore(result);
    } catch (err) {
      setAiScoreError(err instanceof Error ? err.message : 'Failed to score lead.');
    } finally {
      setAiScoreLoading(false);
    }
  };

  const confirmApplyAiScore = () => {
    if (!selectedLead || !pendingAiScore) return;
    updateLead(selectedLead.id, {
      score: pendingAiScore.score,
      scoreReasoning: `${pendingAiScore.tier}: ${pendingAiScore.reasons.join(' ')}`,
      priority: pendingAiScore.score >= 80 ? 'High' : pendingAiScore.score >= 60 ? 'Medium' : 'Low',
    });
    addActivity({
      entityType: 'Lead',
      entityId: selectedLead.id,
      kind: 'AI Action',
      summary: `Confirmed AI Lead Score (${pendingAiScore.score}/100 · ${pendingAiScore.tier}). Next action: ${pendingAiScore.nextActions[0] || 'Follow up'}`,
    });
    if (pendingAiScore.nextActions[0]) {
      const d = new Date();
      d.setDate(d.getDate() + (pendingAiScore.suggestedFollowUpDays || 2));
      addTask({
        title: `${pendingAiScore.nextActions[0]} — ${selectedLead.name}`,
        type: 'Follow-up',
        dueDate: d.toISOString().slice(0, 10),
        dueTime: '10:00',
        priority: pendingAiScore.score >= 80 ? 'High' : 'Medium',
        completed: false,
        assigneeId: selectedLead.ownerId,
        relatedType: 'Lead',
        relatedId: selectedLead.id,
        notes: 'Generated from confirmed AI Lead Scoring recommendation.',
      });
    }
    setPendingAiScore(null);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    addActivity({
      entityType: 'Lead',
      entityId: selectedLead.id,
      kind: 'Note',
      summary: noteInput.trim(),
    });
    setNoteInput('');
  };

  const statusTone = (status: LeadStatus) => {
    if (status === 'Qualified' || status === 'Converted') return 'emerald';
    if (status === 'Proposal') return 'gold';
    if (status === 'Contacted') return 'amber';
    if (status === 'Unqualified') return 'crimson';
    return 'neutral';
  };

  return (
    <div className="space-y-5">
      {/* Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[210px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter leads or companies..."
              className="w-full bg-[#09090B] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[#09090B] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[#09090B] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'score' | 'value' | 'date')}
            className="bg-[#09090B] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="score">Sort: Lead Score</option>
            <option value="value">Sort: Est. Value</option>
            <option value="date">Sort: Newest</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setImportOpen(true)} className={secondaryBtnClass}>
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <button type="button" onClick={openCreateModal} className={primaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Lead</span>
          </button>
        </div>
      </div>

      {importNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
          {importNotice}
        </div>
      )}

      {/* Table */}
      {paged.length === 0 ? (
        <EmptyState
          title="No matching leads found"
          description="Adjust your filters or add a new prospective client to start scoring and tracking follow-ups."
          actionLabel="Create Lead"
          onAction={openCreateModal}
        />
      ) : (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Lead & Role</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right">Est. Value</th>
                  <th className="py-3 px-4">Follow-Up</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {paged.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => {
                      setSelectedLeadId(lead.id);
                      setPendingAiScore(null);
                      setAiScoreError(null);
                    }}
                    className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#F5F2EB]">{lead.name}</p>
                      <p className="text-[11px] text-zinc-500">{lead.title || lead.email}</p>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{lead.companyName}</td>
                    <td className="py-3 px-4 text-zinc-400">{lead.source}</td>
                    <td className="py-3 px-4">
                      <StatusText label={lead.status} tone={statusTone(lead.status)} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={lead.priority}
                        tone={
                          lead.priority === 'High'
                            ? 'crimson'
                            : lead.priority === 'Medium'
                              ? 'amber'
                              : 'neutral'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#E7C873]">
                      {lead.score}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#F5F2EB]">
                      {formatCurrency(lead.estimatedValue)}
                    </td>
                    <td className="py-3 px-4 text-zinc-400 font-mono-tabular">
                      {formatShortDate(lead.followUpDate)}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(lead)}
                          className="text-zinc-400 hover:text-[#E7C873] px-1.5 py-1 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLead(lead.id)}
                          className="text-zinc-500 hover:text-rose-400 p-1"
                          aria-label={`Delete ${lead.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-zinc-400">
            <span>
              Showing <span className="font-mono-tabular text-zinc-200">{paged.length}</span> of{' '}
              <span className="font-mono-tabular text-zinc-200">{filtered.length}</span> leads
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-md border border-white/[0.08] disabled:opacity-40 hover:border-[#D4AF37]/40"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-mono-tabular">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-md border border-white/[0.08] disabled:opacity-40 hover:border-[#D4AF37]/40"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={editingLead ? `Edit Lead · ${editingLead.name}` : 'Add New Lead'}
        subtitle="Capture prospective client details and follow-up cadence."
      >
        <form onSubmit={handleSaveLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
                placeholder="e.g. Sophia Laurent"
              />
            </div>
            <div>
              <label className={labelClass}>Company *</label>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className={inputClass}
                placeholder="e.g. Horizon Labs"
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
                placeholder="sophia@horizon.io"
              />
            </div>
            <div>
              <label className={labelClass}>Role / Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
                placeholder="VP of Operations"
              />
            </div>
            <div>
              <label className={labelClass}>Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                className={inputClass}
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as LeadPriority })}
                className={inputClass}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Estimated Value ($)</label>
              <input
                type="number"
                min={0}
                value={form.estimatedValue}
                onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Assigned Owner</label>
              <select
                value={form.ownerId}
                onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
                className={inputClass}
              >
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Follow-Up Date</label>
              <input
                type="date"
                value={form.followUpDate}
                onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Qualification Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
              placeholder="Pain points, timeline, budget context..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              {editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lead Detail Slide-Over */}
      <SlideOver
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLeadId(null)}
        title={selectedLead?.name || ''}
        subtitle={
          selectedLead ? `${selectedLead.title || 'Lead'} · ${selectedLead.companyName}` : undefined
        }
      >
        {selectedLead && (
          <div className="space-y-6">
            {/* Key Metadata Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-white/[0.08]">
              <div>
                <p className="text-[11px] text-zinc-500">Lead Score</p>
                <p className="text-lg font-bold text-[#E7C873] font-mono-tabular mt-0.5">
                  {selectedLead.score}/100
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Est. Value</p>
                <p className="text-lg font-bold text-[#F5F2EB] font-mono-tabular mt-0.5">
                  {formatCurrency(selectedLead.estimatedValue)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Status</p>
                <select
                  value={selectedLead.status}
                  onChange={(e) => updateLead(selectedLead.id, { status: e.target.value as LeadStatus })}
                  className="mt-1 bg-[#09090B] border border-white/[0.08] rounded-md px-2 py-1 text-xs text-[#F5F2EB]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Follow-up</p>
                <p className="text-xs text-zinc-200 font-mono-tabular mt-1.5">
                  {formatShortDate(selectedLead.followUpDate)}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleRunAiScore(selectedLead)}
                disabled={aiScoreLoading}
                className={secondaryBtnClass}
              >
                <Cpu className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{aiScoreLoading ? 'Scoring with Gemini...' : 'Run AI Lead Scoring'}</span>
              </button>

              {selectedLead.status !== 'Converted' && (
                <button
                  type="button"
                  onClick={() => {
                    convertLead(selectedLead.id, true);
                  }}
                  className={primaryBtnClass}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Convert to Contact & Deal</span>
                </button>
              )}
            </div>

            {aiScoreError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
                {aiScoreError}
              </div>
            )}

            {/* Pending AI Confirmation Panel */}
            {pendingAiScore && (
              <div className="p-4 rounded-xl bg-[#16140E] border border-[#D4AF37]/40 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#E7C873]">
                    AI Score Proposal: {pendingAiScore.score}/100 · {pendingAiScore.tier}
                  </p>
                  <span className="text-[11px] text-zinc-400">Requires confirmation</span>
                </div>
                <div className="text-xs text-zinc-300 space-y-1">
                  <p className="font-medium text-zinc-200">Reasoning:</p>
                  {pendingAiScore.reasons.map((r, i) => (
                    <p key={i} className="text-zinc-400">
                      · {r}
                    </p>
                  ))}
                  <p className="font-medium text-zinc-200 pt-1">Recommended Next Actions:</p>
                  {pendingAiScore.nextActions.map((a, i) => (
                    <p key={i} className="text-zinc-400">
                      0{i + 1}. {a}
                    </p>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingAiScore(null)}
                    className={secondaryBtnClass}
                  >
                    Discard
                  </button>
                  <button type="button" onClick={confirmApplyAiScore} className={primaryBtnClass}>
                    Confirm & Save Score + Task
                  </button>
                </div>
              </div>
            )}

            {/* Profile Info */}
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-[#F5F2EB]">Details & Context</p>
              <p className="text-zinc-400">
                Email: <span className="text-zinc-200">{selectedLead.email || '—'}</span> · Phone:{' '}
                <span className="text-zinc-200">{selectedLead.phone || '—'}</span>
              </p>
              <p className="text-zinc-300 leading-relaxed pt-1">{selectedLead.notes || 'No notes recorded.'}</p>
              {selectedLead.scoreReasoning && (
                <p className="text-zinc-400 italic pt-1">Last score rationale: {selectedLead.scoreReasoning}</p>
              )}
            </div>

            {/* Log Activity / Note */}
            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <p className="text-xs font-semibold text-[#F5F2EB]">Notes & Activity Timeline</p>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Log a call summary, email note, or next step..."
                  className={inputClass}
                />
                <button type="submit" className={secondaryBtnClass}>
                  Log Note
                </button>
              </form>
              <div className="divide-y divide-white/[0.06]">
                {activities
                  .filter((a) => a.entityId === selectedLead.id)
                  .map((act) => (
                    <div key={act.id} className="py-2.5 text-xs">
                      <p className="text-zinc-200">{act.summary}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5 font-mono-tabular">
                        {act.kind} · {formatDateTime(act.timestamp)}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </SlideOver>
      {/* Lead Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Leads (CSV)"
        subtitle="Upload a .csv file or paste comma-separated rows: Name, Email, Company, Title, Source, Value."
      >
        <form onSubmit={handleImportCsv} className="space-y-4">
          <div>
            <label className={labelClass}>Upload CSV File (Optional)</label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') setCsvText(reader.result);
                };
                reader.readAsText(file);
              }}
              className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-white/[0.08] file:bg-[#17171D] file:text-xs file:text-[#E7C873] hover:file:border-[#D4AF37]/40"
            />
          </div>
          <div>
            <label className={labelClass}>CSV Rows Preview / Editor</label>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className={`${inputClass} font-mono-tabular text-xs`}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setImportOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              <Upload className="w-3.5 h-3.5" />
              <span>Import Leads</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
