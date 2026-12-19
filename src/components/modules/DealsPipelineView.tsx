import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Columns3, List, Plus, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Deal } from '../../types/crm';
import { LUXURY_EASE } from '../ui/MotionPrimitives';
import {
  Modal,
  SlideOver,
  StatusText,
  formatCurrency,
  formatShortDate,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function DealsPipelineView() {
  const { deals, stages, companies, contacts, team, currentUser, addDeal, updateDeal, moveDealStage, deleteDeal } =
    useCRM();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    companyId: companies[0]?.id || '',
    contactId: contacts[0]?.id || '',
    stageId: stages[0]?.id || '',
    value: 35000,
    expectedCloseDate: '2027-01-15',
    ownerId: currentUser?.id || '',
    notes: '',
  });

  const selectedDeal = useMemo(() => deals.find((d) => d.id === selectedDealId) ?? null, [deals, selectedDealId]);

  const totals = useMemo(() => {
    const open = deals.filter((d) => d.status === 'Open');
    return {
      totalOpen: open.reduce((s, d) => s + d.value, 0),
      weighted: open.reduce((s, d) => s + d.value * (d.probability / 100), 0),
      won: deals.filter((d) => d.status === 'Won').reduce((s, d) => s + d.value, 0),
    };
  }, [deals]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const stage = stages.find((s) => s.id === form.stageId) ?? stages[0];
    addDeal({
      ...form,
      stageId: stage.id,
      probability: stage.probability,
      status: stage.probability === 100 ? 'Won' : 'Open',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-zinc-500">Open Pipeline: </span>
            <span className="font-mono-tabular font-semibold text-[#F5F2EB]">{formatCurrency(totals.totalOpen)}</span>
          </div>
          <div>
            <span className="text-zinc-500">Weighted Forecast: </span>
            <span className="font-mono-tabular font-semibold text-[#E7C873]">{formatCurrency(totals.weighted)}</span>
          </div>
          <div>
            <span className="text-zinc-500">Closed Won: </span>
            <span className="font-mono-tabular font-semibold text-emerald-400">{formatCurrency(totals.won)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#09090B] border border-white/[0.08] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors ${
                viewMode === 'kanban' ? 'text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {viewMode === 'kanban' && (
                <motion.div
                  layoutId="deals-view-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-[#17171D] rounded-md"
                />
              )}
              <Columns3 className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors ${
                viewMode === 'list' ? 'text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {viewMode === 'list' && (
                <motion.div
                  layoutId="deals-view-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-[#17171D] rounded-md"
                />
              )}
              <List className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">List</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setForm({
                title: '',
                companyId: companies[0]?.id || '',
                contactId: contacts[0]?.id || '',
                stageId: stages[0]?.id || '',
                value: 35000,
                expectedCloseDate: '2027-01-15',
                ownerId: currentUser?.id || team[0]?.id || '',
                notes: '',
              });
              setModalOpen(true);
            }}
            className={primaryBtnClass}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Deal</span>
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {stages.map((stage) => {
            const stageDeals = deals.filter((d) => d.stageId === stage.id);
            const stageTotal = stageDeals.reduce((s, d) => s + d.value, 0);
            return (
              <div
                key={stage.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragDealId) {
                    moveDealStage(dragDealId, stage.id);
                    setDragDealId(null);
                  }
                }}
                className="w-72 shrink-0 bg-[#111115] border border-white/[0.08] rounded-xl flex flex-col max-h-[68vh]"
              >
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F2EB]">
                      {stage.name} <span className="text-zinc-500 font-mono-tabular ml-1">{stageDeals.length}</span>
                    </p>
                    <p className="text-[11px] text-[#E7C873] font-mono-tabular mt-0.5">{formatCurrency(stageTotal)}</p>
                  </div>
                  <span className="text-[11px] text-zinc-500 font-mono-tabular">{stage.probability}%</span>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                  {stageDeals.length === 0 ? (
                    <p className="text-[11px] text-zinc-600 text-center py-8">Drop deal here</p>
                  ) : (
                    stageDeals.map((deal) => {
                      const comp = companies.find((c) => c.id === deal.companyId);
                      const owner = team.find((m) => m.id === deal.ownerId);
                      return (
                        <motion.div
                          key={deal.id}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -2 }}
                          transition={{ duration: 0.18, ease: LUXURY_EASE }}
                          draggable
                          onDragStart={() => setDragDealId(deal.id)}
                          onClick={() => setSelectedDealId(deal.id)}
                          className="p-3.5 rounded-lg bg-[#17171D] border border-white/[0.07] hover:border-[#D4AF37]/45 cursor-grab active:cursor-grabbing transition-colors space-y-2"
                        >
                          <p className="text-xs font-semibold text-[#F5F2EB] leading-snug">{deal.title}</p>
                          <p className="text-[11px] text-zinc-400">{comp?.name || 'Account'}</p>
                          <div className="flex items-center justify-between pt-1 text-[11px]">
                            <span className="font-mono-tabular font-semibold text-[#E7C873]">
                              {formatCurrency(deal.value)}
                            </span>
                            <span className="text-zinc-500 font-mono-tabular">
                              {formatShortDate(deal.expectedCloseDate)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-white/[0.05]">
                            <span className="text-[11px] text-zinc-500 truncate">{owner?.name || 'Unassigned'}</span>
                            <select
                              value={deal.stageId}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => moveDealStage(deal.id, e.target.value)}
                              className="bg-[#09090B] border border-white/[0.08] rounded px-1.5 py-0.5 text-[10px] text-zinc-300"
                              aria-label="Change deal stage"
                            >
                              {stages.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Deal Title</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Value</th>
                  <th className="py-3 px-4 text-right">Prob.</th>
                  <th className="py-3 px-4">Close Date</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {deals.map((deal) => {
                  const stage = stages.find((s) => s.id === deal.stageId);
                  const comp = companies.find((c) => c.id === deal.companyId);
                  const owner = team.find((m) => m.id === deal.ownerId);
                  return (
                    <tr
                      key={deal.id}
                      onClick={() => setSelectedDealId(deal.id)}
                      className="hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="py-3 px-4 font-medium text-[#F5F2EB]">{deal.title}</td>
                      <td className="py-3 px-4 text-zinc-300">{comp?.name || '—'}</td>
                      <td className="py-3 px-4">
                        <StatusText
                          label={stage?.name || 'Stage'}
                          tone={deal.status === 'Won' ? 'emerald' : deal.status === 'Lost' ? 'crimson' : 'gold'}
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#E7C873]">
                        {formatCurrency(deal.value)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-zinc-400">{deal.probability}%</td>
                      <td className="py-3 px-4 font-mono-tabular text-zinc-400">
                        {formatShortDate(deal.expectedCloseDate)}
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{owner?.name || '—'}</td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => deleteDeal(deal.id)}
                          className="text-zinc-500 hover:text-rose-400 p-1"
                          aria-label={`Delete ${deal.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Sales Opportunity">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Deal Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputClass}
              placeholder="e.g. Q1 Enterprise Expansion"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Company</label>
              <select
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                className={inputClass}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Pipeline Stage</label>
              <select
                value={form.stageId}
                onChange={(e) => setForm({ ...form, stageId: e.target.value })}
                className={inputClass}
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.probability}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Deal Value ($)</label>
              <input
                type="number"
                min={0}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Expected Close Date</label>
              <input
                type="date"
                value={form.expectedCloseDate}
                onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Deal Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Deal
            </button>
          </div>
        </form>
      </Modal>

      <SlideOver
        open={Boolean(selectedDeal)}
        onClose={() => setSelectedDealId(null)}
        title={selectedDeal?.title || ''}
        subtitle={
          selectedDeal ? companies.find((c) => c.id === selectedDeal.companyId)?.name || 'Account' : undefined
        }
      >
        {selectedDeal && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Value ($)</label>
                <input
                  type="number"
                  value={selectedDeal.value}
                  onChange={(e) => updateDeal(selectedDeal.id, { value: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Stage</label>
                <select
                  value={selectedDeal.stageId}
                  onChange={(e) => moveDealStage(selectedDeal.id, e.target.value)}
                  className={inputClass}
                >
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Status</label>
                <select
                  value={selectedDeal.status}
                  onChange={(e) => updateDeal(selectedDeal.id, { status: e.target.value as Deal['status'] })}
                  className={inputClass}
                >
                  <option value="Open">Open</option>
                  <option value="Won">Won</option>
                  <option value="Lost">Lost</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Expected Close</label>
                <input
                  type="date"
                  value={selectedDeal.expectedCloseDate}
                  onChange={(e) => updateDeal(selectedDeal.id, { expectedCloseDate: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={4}
                value={selectedDeal.notes}
                onChange={(e) => updateDeal(selectedDeal.id, { notes: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
