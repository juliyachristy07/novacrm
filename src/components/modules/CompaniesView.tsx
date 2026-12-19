import React, { useMemo, useState } from 'react';
import { Building2, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { SpotlightCard } from '../ui/MotionPrimitives';
import {
  EmptyState,
  Modal,
  SlideOver,
  formatCurrency,
  formatDateTime,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function CompaniesView() {
  const {
    companies,
    contacts,
    leads,
    deals,
    invoices,
    activities,
    team,
    currentUser,
    addCompany,
    deleteCompany,
    addActivity,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const [form, setForm] = useState({
    name: '',
    industry: '',
    website: '',
    size: '50-100 employees',
    annualRevenue: 10000000,
    location: '',
    accountOwnerId: currentUser?.id || '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedId) ?? null,
    [companies, selectedId]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addCompany(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies or industries..."
            className="w-full bg-[#09090B] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              name: '',
              industry: '',
              website: '',
              size: '50-100 employees',
              annualRevenue: 10000000,
              location: '',
              accountOwnerId: currentUser?.id || team[0]?.id || '',
              notes: '',
            });
            setModalOpen(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Company</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No companies found"
          description="Create organization profiles to link contacts, pipeline deals, and invoices under one account."
          actionLabel="Add Company"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((company, idx) => {
            const compContacts = contacts.filter((c) => c.companyId === company.id);
            const compDeals = deals.filter((d) => d.companyId === company.id);
            const pipelineSum = compDeals.reduce((s, d) => s + d.value, 0);
            const owner = team.find((m) => m.id === company.accountOwnerId);
            return (
              <SpotlightCard
                key={company.id}
                delay={idx * 0.04}
                onClick={() => setSelectedId(company.id)}
                className="p-5 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-lg bg-[#181712] border border-[#D4AF37]/25 text-[#E7C873] shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#F5F2EB] truncate">{company.name}</h3>
                        <p className="text-xs text-zinc-400 truncate">
                          {company.industry} · {company.location}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCompany(company.id);
                      }}
                      className="text-zinc-500 hover:text-rose-400 p-1"
                      aria-label={`Delete ${company.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-zinc-400 mt-3 line-clamp-2 leading-relaxed">{company.notes}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/[0.07] grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-[11px] text-zinc-500">Contacts</p>
                    <p className="font-mono-tabular font-semibold text-[#F5F2EB] mt-0.5">{compContacts.length}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Deal Value</p>
                    <p className="font-mono-tabular font-semibold text-[#E7C873] mt-0.5">
                      {formatCurrency(pipelineSum)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Owner</p>
                    <p className="text-zinc-300 truncate mt-0.5">{owner?.name.split(' ')[0] || '—'}</p>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Organization" subtitle="Create an account profile.">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Company Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Industry *</label>
              <input
                type="text"
                required
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Annual Revenue ($)</label>
              <input
                type="number"
                value={form.annualRevenue}
                onChange={(e) => setForm({ ...form, annualRevenue: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Account Summary</label>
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
              Save Company
            </button>
          </div>
        </form>
      </Modal>

      <SlideOver
        open={Boolean(selectedCompany)}
        onClose={() => setSelectedId(null)}
        title={selectedCompany?.name || ''}
        subtitle={
          selectedCompany
            ? `${selectedCompany.industry} · ${selectedCompany.size} · ${selectedCompany.location}`
            : undefined
        }
      >
        {selectedCompany && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-3 gap-4 pb-5 border-b border-white/[0.08]">
              <div>
                <p className="text-zinc-500">Annual Revenue</p>
                <p className="text-sm font-semibold text-[#F5F2EB] font-mono-tabular mt-1">
                  {formatCurrency(selectedCompany.annualRevenue)}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Active Deals</p>
                <p className="text-sm font-semibold text-[#E7C873] font-mono-tabular mt-1">
                  {deals.filter((d) => d.companyId === selectedCompany.id).length}
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Billed Invoices</p>
                <p className="text-sm font-semibold text-emerald-400 font-mono-tabular mt-1">
                  {formatCurrency(
                    invoices.filter((i) => i.companyId === selectedCompany.id).reduce((s, i) => s + i.amount, 0)
                  )}
                </p>
              </div>
            </div>

            {selectedCompany.website && (
              <a
                href={selectedCompany.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[#E7C873] hover:underline"
              >
                <span>{selectedCompany.website}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            <div>
              <p className="font-semibold text-[#F5F2EB] mb-2">Associated Contacts & Leads</p>
              <div className="divide-y divide-white/[0.06]">
                {contacts
                  .filter((c) => c.companyId === selectedCompany.id)
                  .map((c) => (
                    <div key={c.id} className="py-2 flex justify-between">
                      <span className="text-zinc-200 font-medium">{c.name}</span>
                      <span className="text-zinc-400">{c.title}</span>
                    </div>
                  ))}
                {leads
                  .filter((l) => l.companyId === selectedCompany.id || l.companyName === selectedCompany.name)
                  .map((l) => (
                    <div key={l.id} className="py-2 flex justify-between">
                      <span className="text-zinc-300">{l.name} (Lead)</span>
                      <span className="text-[#E7C873] font-mono-tabular">Score {l.score}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <p className="font-semibold text-[#F5F2EB] mb-2">Related Deals</p>
              <div className="divide-y divide-white/[0.06]">
                {deals
                  .filter((d) => d.companyId === selectedCompany.id)
                  .map((d) => (
                    <div key={d.id} className="py-2 flex justify-between">
                      <span className="text-zinc-200">{d.title}</span>
                      <span className="font-mono-tabular text-[#E7C873]">{formatCurrency(d.value)}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <p className="font-semibold text-[#F5F2EB]">Company Activity History</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!note.trim()) return;
                  addActivity({
                    entityType: 'Company',
                    entityId: selectedCompany.id,
                    kind: 'Note',
                    summary: note.trim(),
                  });
                  setNote('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Log account note..."
                  className={inputClass}
                />
                <button type="submit" className={secondaryBtnClass}>
                  Log
                </button>
              </form>
              <div className="divide-y divide-white/[0.06]">
                {activities
                  .filter((a) => a.entityId === selectedCompany.id)
                  .map((act) => (
                    <div key={act.id} className="py-2">
                      <p className="text-zinc-200">{act.summary}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5 font-mono-tabular">
                        {formatDateTime(act.timestamp)}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
