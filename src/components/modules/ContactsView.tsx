import React, { useMemo, useState } from 'react';
import { Cpu, Mail, Plus, Search, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { aiClient, CustomerIntelResult, EmailGeneratorResult, SentimentResult } from '../../services/aiClient';
import { Contact } from '../../types/crm';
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

export function ContactsView() {
  const {
    contacts,
    companies,
    deals,
    tasks,
    activities,
    team,
    currentUser,
    workspaceSettings,
    addContact,
    updateContact,
    deleteContact,
    addActivity,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    title: '',
    companyId: companies[0]?.id || '',
    ownerId: currentUser?.id || '',
    sentiment: 'Positive' as Contact['sentiment'],
    notes: '',
  });

  // Contextual AI tools inside Contact drawer
  const [aiTab, setAiTab] = useState<'intel' | 'email' | 'sentiment'>('intel');
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [intel, setIntel] = useState<CustomerIntelResult | null>(null);
  const [emailPurpose, setEmailPurpose] = useState('Executive check-in and proposal next steps');
  const [emailDraft, setEmailDraft] = useState<EmailGeneratorResult | null>(null);
  const [sentimentInput, setSentimentInput] = useState('');
  const [sentimentRes, setSentimentRes] = useState<SentimentResult | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedContactId) ?? null,
    [contacts, selectedContactId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (sentimentFilter !== 'All' && c.sentiment !== sentimentFilter) return false;
      const comp = companies.find((co) => co.id === c.companyId);
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q) &&
        !(comp?.name.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [contacts, companies, search, sentimentFilter]);

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addContact({
      ...form,
      lastContactedAt: new Date().toISOString(),
      tags: ['Client'],
    });
    setModalOpen(false);
  };

  const runCustomerIntel = async (contact: Contact) => {
    setLoadingAI(true);
    setAiError(null);
    try {
      const comp = companies.find((c) => c.id === contact.companyId);
      const relDeals = deals.filter((d) => d.contactId === contact.id || d.companyId === contact.companyId);
      const relActs = activities.filter((a) => a.entityId === contact.id || a.entityId === contact.companyId);
      const res = await aiClient.customerIntelligence({
        contact,
        company: comp,
        deals: relDeals,
        activities: relActs,
      });
      setIntel(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze customer.');
    } finally {
      setLoadingAI(false);
    }
  };

  const runEmailGenerator = async (contact: Contact) => {
    setLoadingAI(true);
    setAiError(null);
    try {
      const comp = companies.find((c) => c.id === contact.companyId);
      const relDeal = deals.find((d) => d.contactId === contact.id || d.companyId === contact.companyId);
      const res = await aiClient.generateEmail({
        recipient: contact,
        company: comp,
        deal: relDeal,
        purpose: emailPurpose,
        tone: workspaceSettings.aiTone,
      });
      setEmailDraft(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate email.');
    } finally {
      setLoadingAI(false);
    }
  };

  const runSentimentAnalysis = async (contact: Contact) => {
    if (!sentimentInput.trim()) return;
    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await aiClient.analyzeSentiment(sentimentInput, contact.name);
      setSentimentRes(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze sentiment.');
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts or companies..."
              className="w-full bg-[#09090B] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <select
            value={sentimentFilter}
            onChange={(e) => setSentimentFilter(e.target.value)}
            className="bg-[#09090B] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="All">All Sentiments</option>
            <option value="Positive">Positive</option>
            <option value="Neutral">Neutral</option>
            <option value="Negative">Negative</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              name: '',
              email: '',
              phone: '',
              title: '',
              companyId: companies[0]?.id || '',
              ownerId: currentUser?.id || team[0]?.id || '',
              sentiment: 'Positive',
              notes: '',
            });
            setModalOpen(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Contact</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No contacts match your query"
          description="Add customer stakeholders or convert qualified leads to build your relationship directory."
          actionLabel="Add Contact"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Email & Phone</th>
                  <th className="py-3 px-4">Sentiment</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Last Contacted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filtered.map((contact) => {
                  const company = companies.find((c) => c.id === contact.companyId);
                  const owner = team.find((m) => m.id === contact.ownerId);
                  return (
                    <tr
                      key={contact.id}
                      onClick={() => {
                        setSelectedContactId(contact.id);
                        setIntel(null);
                        setEmailDraft(null);
                        setSentimentRes(null);
                        setAiError(null);
                      }}
                      className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#F5F2EB]">{contact.name}</p>
                        <p className="text-[11px] text-zinc-500">{contact.title}</p>
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{company?.name || 'Independent'}</td>
                      <td className="py-3 px-4">
                        <p className="text-zinc-300">{contact.email}</p>
                        <p className="text-[11px] text-zinc-500 font-mono-tabular">{contact.phone}</p>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText
                          label={contact.sentiment}
                          tone={
                            contact.sentiment === 'Positive'
                              ? 'emerald'
                              : contact.sentiment === 'Negative'
                                ? 'crimson'
                                : 'amber'
                          }
                        />
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{owner?.name || '—'}</td>
                      <td className="py-3 px-4 text-zinc-400 font-mono-tabular">
                        {formatShortDate(contact.lastContactedAt)}
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => deleteContact(contact.id)}
                          className="text-zinc-500 hover:text-rose-400 p-1"
                          aria-label={`Delete ${contact.name}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Contact"
        subtitle="Link stakeholder profile to a company and relationship owner."
      >
        <form onSubmit={handleCreateContact} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Job Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
            </div>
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
              <label className={labelClass}>Owner</label>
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
          </div>
          <div>
            <label className={labelClass}>Notes</label>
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
              Save Contact
            </button>
          </div>
        </form>
      </Modal>

      <SlideOver
        open={Boolean(selectedContact)}
        onClose={() => setSelectedContactId(null)}
        title={selectedContact?.name || ''}
        subtitle={
          selectedContact
            ? `${selectedContact.title} · ${companies.find((c) => c.id === selectedContact.companyId)?.name || 'Independent'}`
            : undefined
        }
      >
        {selectedContact && (
          <div className="space-y-6">
            {/* Related Deals & Tasks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-white/[0.08] text-xs">
              <div>
                <p className="text-zinc-500 mb-1.5">Associated Deals</p>
                {deals
                  .filter((d) => d.contactId === selectedContact.id || d.companyId === selectedContact.companyId)
                  .map((d) => (
                    <p key={d.id} className="text-[#F5F2EB] font-medium">
                      {d.title} · <span className="font-mono-tabular text-[#E7C873]">{formatCurrency(d.value)}</span>
                    </p>
                  ))}
              </div>
              <div>
                <p className="text-zinc-500 mb-1.5">Open Tasks</p>
                {tasks
                  .filter((t) => !t.completed && t.relatedId === selectedContact.id)
                  .map((t) => (
                    <p key={t.id} className="text-zinc-300">
                      {t.title} ({formatShortDate(t.dueDate)})
                    </p>
                  ))}
                {tasks.filter((t) => !t.completed && t.relatedId === selectedContact.id).length === 0 && (
                  <p className="text-zinc-500">No pending tasks</p>
                )}
              </div>
            </div>

            {/* AI Workspace Tools for this Contact */}
            <div className="border border-[#D4AF37]/25 bg-[#16140E] rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1 p-1 bg-[#09090B] rounded-lg border border-white/[0.06]">
                  {[
                    { id: 'intel', label: 'Customer Intel' },
                    { id: 'email', label: 'Email Draft' },
                    { id: 'sentiment', label: 'Sentiment' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAiTab(tab.id as 'intel' | 'email' | 'sentiment')}
                      className={`px-3 py-1 text-xs rounded-md transition-colors ${
                        aiTab === tab.id ? 'bg-[#D4AF37] text-[#09090B] font-semibold' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {aiError && (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5">
                  {aiError}
                </p>
              )}

              {aiTab === 'intel' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={loadingAI}
                    onClick={() => runCustomerIntel(selectedContact)}
                    className={secondaryBtnClass}
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{loadingAI ? 'Synthesizing...' : 'Generate Customer Intelligence'}</span>
                  </button>
                  {intel && (
                    <div className="text-xs space-y-2.5 text-zinc-300">
                      <p className="leading-relaxed text-[#F5F2EB]">{intel.executiveSummary}</p>
                      <p className="text-[#E7C873] font-medium">Next Best Move: {intel.nextBestMove}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <p className="text-emerald-400 font-medium mb-1">Buying Signals</p>
                          {intel.buyingSignals.map((s, i) => (
                            <p key={i} className="text-zinc-400">
                              · {s}
                            </p>
                          ))}
                        </div>
                        <div>
                          <p className="text-amber-400 font-medium mb-1">Risk Factors</p>
                          {intel.riskFactors.map((r, i) => (
                            <p key={i} className="text-zinc-400">
                              · {r}
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {aiTab === 'email' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={emailPurpose}
                      onChange={(e) => setEmailPurpose(e.target.value)}
                      className={inputClass}
                      placeholder="Email objective..."
                    />
                    <button
                      type="button"
                      disabled={loadingAI}
                      onClick={() => runEmailGenerator(selectedContact)}
                      className={primaryBtnClass}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{loadingAI ? 'Drafting...' : 'Draft Email'}</span>
                    </button>
                  </div>
                  {emailDraft && (
                    <div className="p-3 bg-[#09090B] border border-white/[0.08] rounded-lg space-y-2 text-xs">
                      <p className="font-semibold text-[#E7C873]">Subject: {emailDraft.subject}</p>
                      <p className="whitespace-pre-wrap text-zinc-200 leading-relaxed">{emailDraft.body}</p>
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            addActivity({
                              entityType: 'Contact',
                              entityId: selectedContact.id,
                              kind: 'Email',
                              summary: `Logged AI-drafted email: "${emailDraft.subject}"`,
                            });
                            setEmailDraft(null);
                          }}
                          className={secondaryBtnClass}
                        >
                          Confirm & Log Email Activity
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {aiTab === 'sentiment' && (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={sentimentInput}
                    onChange={(e) => setSentimentInput(e.target.value)}
                    placeholder="Paste client email reply or feedback to analyze sentiment..."
                    className={inputClass}
                  />
                  <button
                    type="button"
                    disabled={loadingAI || !sentimentInput.trim()}
                    onClick={() => runSentimentAnalysis(selectedContact)}
                    className={secondaryBtnClass}
                  >
                    <span>{loadingAI ? 'Analyzing...' : 'Analyze Sentiment'}</span>
                  </button>
                  {sentimentRes && (
                    <div className="p-3 bg-[#09090B] border border-white/[0.08] rounded-lg space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <StatusText
                          label={`${sentimentRes.sentiment} (${sentimentRes.confidence}% confidence)`}
                          tone={
                            sentimentRes.sentiment === 'Positive'
                              ? 'emerald'
                              : sentimentRes.sentiment === 'Negative'
                                ? 'crimson'
                                : 'amber'
                          }
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateContact(selectedContact.id, {
                              sentiment:
                                sentimentRes.sentiment === 'Positive' ||
                                sentimentRes.sentiment === 'Negative' ||
                                sentimentRes.sentiment === 'Neutral'
                                  ? sentimentRes.sentiment
                                  : 'Neutral',
                            });
                          }}
                          className="text-[#E7C873] hover:underline font-medium"
                        >
                          Confirm & Update Contact Sentiment
                        </button>
                      </div>
                      <p className="text-zinc-300">Tone Guidance: {sentimentRes.recommendedResponseTone}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interaction History */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#F5F2EB]">Interaction History</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteInput.trim()) return;
                  addActivity({
                    entityType: 'Contact',
                    entityId: selectedContact.id,
                    kind: 'Note',
                    summary: noteInput.trim(),
                  });
                  setNoteInput('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Record interaction note..."
                  className={inputClass}
                />
                <button type="submit" className={secondaryBtnClass}>
                  Save
                </button>
              </form>
              <div className="divide-y divide-white/[0.06]">
                {activities
                  .filter((a) => a.entityId === selectedContact.id)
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
    </div>
  );
}
