import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Cpu, FileText, Lightbulb, Mail, MessageSquare, Send, Sparkles, UserCheck, Wand2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import {
  aiClient,
  BusinessInsightsResult,
  ContentStudioResult,
  CustomerIntelResult,
  EmailGeneratorResult,
  LeadScoreResult,
  MeetingSummaryResult,
  NLExtractResult,
  SentimentResult,
} from '../../services/aiClient';
import {
  StatusText,
  formatCurrency,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export type StudioTab =
  | 'assistant'
  | 'scoring'
  | 'email'
  | 'meeting'
  | 'content'
  | 'insights'
  | 'intelligence'
  | 'nl-entry';

export function AIStudioView({ initialTab = 'assistant' }: { initialTab?: StudioTab }) {
  const {
    leads,
    contacts,
    companies,
    deals,
    tasks,
    activities,
    invoices,
    currentUser,
    workspaceSettings,
    addLead,
    updateLead,
    addDeal,
    addTask,
    addActivity,
    stages,
  } = useCRM();

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // 1. Assistant State
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Ask any question about your active pipeline, overdue tasks, lead quality, or revenue forecast. Responses are grounded directly in your current workspace records.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // 2. NL Entry State
  const [nlText, setNlText] = useState(
    'Met Lucas Bennett, VP of Engineering at Helios Grid, yesterday. Interested in a $42,000 CRM Architecture project closing in 25 days. Follow up with a technical proposal in 2 days.'
  );
  const [nlResult, setNlResult] = useState<NLExtractResult | null>(null);
  const [nlSavedMsg, setNlSavedMsg] = useState<string | null>(null);

  // 3. Meeting Summarizer State
  const [transcript, setTranscript] = useState(
    'Call with Nadia Al-Mansoor (COO, Kestrel FinTech). Nadia confirmed budget approval for the $48,000 Revenue Ops Retainer. Legal team requested the SOC2 addendum by Friday. Agreed to kick off onboarding on January 6 if MSA is signed before Dec 28.'
  );
  const [meetingRes, setMeetingRes] = useState<MeetingSummaryResult | null>(null);
  const [tasksCreatedMsg, setTasksCreatedMsg] = useState<string | null>(null);

  // 4. Email Generator State
  const [selectedContactId, setSelectedContactId] = useState(contacts[0]?.id || '');
  const [emailPurpose, setEmailPurpose] = useState('Follow up on commercial proposal and confirm next steps');
  const [emailResult, setEmailResult] = useState<EmailGeneratorResult | null>(null);

  // 5. Content Studio State
  const [channel, setChannel] = useState('LinkedIn Executive Post');
  const [topic, setTopic] = useState('How mid-market B2B teams eliminate pipeline leakage with AI-assisted follow-ups');
  const [audience, setAudience] = useState('Founders & VPs of Revenue');
  const [contentRes, setContentRes] = useState<ContentStudioResult | null>(null);
  const [copied, setCopied] = useState(false);

  // 6. AI Lead Scoring State
  const [selectedLeadId, setSelectedLeadId] = useState(leads[0]?.id || '');
  const [leadScoreRes, setLeadScoreRes] = useState<LeadScoreResult | null>(null);

  // 7. AI Business Insights State
  const [insightsRes, setInsightsRes] = useState<BusinessInsightsResult | null>(null);

  // 8. Customer Intelligence & Sentiment State
  const [intelContactId, setIntelContactId] = useState(contacts[0]?.id || '');
  const [intelRes, setIntelRes] = useState<CustomerIntelResult | null>(null);
  const [sentimentInput, setSentimentInput] = useState(
    'We love the strategic roadmap you presented, though legal review of the MSA terms may push signature to early next week.'
  );
  const [sentimentRes, setSentimentRes] = useState<SentimentResult | null>(null);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;
    const q = chatInput.trim();
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setChatInput('');
    setLoading(true);
    setError(null);
    try {
      const crmContext = {
        leads: leads.map((l) => ({
          name: l.name,
          company: l.companyName,
          status: l.status,
          score: l.score,
          value: l.estimatedValue,
          priority: l.priority,
        })),
        deals: deals.map((d) => ({
          title: d.title,
          value: d.value,
          status: d.status,
          probability: d.probability,
          closeDate: d.expectedCloseDate,
        })),
        overdueTasks: tasks.filter((t) => !t.completed && t.dueDate < '2026-12-18'),
        pendingTasks: tasks.filter((t) => !t.completed),
        invoices: invoices.map((i) => ({ number: i.invoiceNumber, amount: i.amount, status: i.status })),
      };
      const res = await aiClient.chat(q, crmContext, workspaceSettings.aiTone);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI query failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleExtractNL = async () => {
    if (!nlText.trim()) return;
    setLoading(true);
    setError(null);
    setNlSavedMsg(null);
    try {
      const res = await aiClient.extractNaturalLanguage(nlText);
      setNlResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setLoading(false);
    }
  };

  const confirmSaveNLExtraction = () => {
    if (!nlResult) return;
    const priority =
      nlResult.lead.priority === 'High' || nlResult.lead.priority === 'Low' ? nlResult.lead.priority : 'Medium';

    const createdLead = nlResult.lead.name
      ? addLead({
          name: nlResult.lead.name,
          email: nlResult.lead.email || '',
          phone: nlResult.lead.phone || '',
          title: nlResult.lead.title || '',
          companyName: nlResult.lead.companyName || 'Independent',
          source: 'Inbound Web',
          status: 'Qualified',
          priority,
          score: priority === 'High' ? 82 : 68,
          estimatedValue: nlResult.lead.estimatedValue || nlResult.deal.value || 20000,
          ownerId: currentUser?.id || '',
          followUpDate: new Date(Date.now() + (nlResult.task.dueInDays || 2) * 86400000)
            .toISOString()
            .slice(0, 10),
          notes: nlResult.lead.notes || nlText,
        })
      : null;

    if (nlResult.deal.title && nlResult.deal.value > 0) {
      const firstStage = stages[0];
      const compId = companies[0]?.id || '';
      if (firstStage && compId) {
        addDeal({
          title: nlResult.deal.title,
          companyId: compId,
          stageId: firstStage.id,
          value: nlResult.deal.value,
          expectedCloseDate: new Date(Date.now() + (nlResult.deal.closeInDays || 30) * 86400000)
            .toISOString()
            .slice(0, 10),
          ownerId: currentUser?.id || '',
          probability: firstStage.probability,
          status: 'Open',
          notes: nlResult.confidenceNote,
        });
      }
    }

    if (nlResult.task.title) {
      addTask({
        title: nlResult.task.title,
        type: 'Follow-up',
        dueDate: new Date(Date.now() + (nlResult.task.dueInDays || 2) * 86400000)
          .toISOString()
          .slice(0, 10),
        dueTime: '10:00',
        priority: nlResult.task.priority === 'High' ? 'High' : 'Medium',
        completed: false,
        assigneeId: currentUser?.id || '',
        relatedType: createdLead ? 'Lead' : undefined,
        relatedId: createdLead?.id,
        notes: 'Created via AI Natural Language Entry confirmation.',
      });
    }

    setNlSavedMsg('Confirmed and saved extracted Lead, Opportunity, and Follow-up Task into workspace.');
    setNlResult(null);
  };

  const handleSummarizeMeeting = async () => {
    if (!transcript.trim()) return;
    setLoading(true);
    setError(null);
    setTasksCreatedMsg(null);
    try {
      const res = await aiClient.summarizeMeeting(transcript, { workspaceUser: currentUser?.name });
      setMeetingRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Meeting summarization failed.');
    } finally {
      setLoading(false);
    }
  };

  const confirmCreateMeetingTasks = () => {
    if (!meetingRes) return;
    meetingRes.actionItems.forEach((item) => {
      const due = new Date(Date.now() + (item.dueInDays || 2) * 86400000).toISOString().slice(0, 10);
      addTask({
        title: item.title,
        type: 'Follow-up',
        dueDate: due,
        dueTime: '10:00',
        priority: item.priority || 'Medium',
        completed: false,
        assigneeId: currentUser?.id || '',
        notes: `Extracted from AI Meeting Summary: ${meetingRes.summary.slice(0, 120)}`,
      });
    });
    setTasksCreatedMsg(`Created ${meetingRes.actionItems.length} action items in Tasks & Calendar.`);
  };

  const handleGenerateEmail = async () => {
    const recipient = contacts.find((c) => c.id === selectedContactId);
    if (!recipient) return;
    setLoading(true);
    setError(null);
    try {
      const company = companies.find((c) => c.id === recipient.companyId);
      const deal = deals.find((d) => d.contactId === recipient.id || d.companyId === recipient.companyId);
      const res = await aiClient.generateEmail({
        recipient,
        company,
        deal,
        purpose: emailPurpose,
        tone: workspaceSettings.aiTone,
      });
      setEmailResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateContent = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await aiClient.generateContent({
        channel,
        topic,
        audience,
        tone: workspaceSettings.aiTone,
      });
      setContentRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Content generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleScoreSelectedLead = async () => {
    const lead = leads.find((l) => l.id === selectedLeadId);
    if (!lead) return;
    setLoading(true);
    setError(null);
    try {
      const comp = companies.find((c) => c.id === lead.companyId || c.name === lead.companyName);
      const relActs = activities.filter((a) => a.entityId === lead.id);
      const res = await aiClient.scoreLead(lead, comp, relActs);
      setLeadScoreRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lead scoring failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateInsights = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await aiClient.businessInsights({
        totalLeads: leads.length,
        openDeals: deals.filter((d) => d.status === 'Open').length,
        pipelineValue: deals.filter((d) => d.status === 'Open').reduce((s, d) => s + d.value, 0),
        overdueTasks: tasks.filter((t) => !t.completed && t.dueDate < '2026-12-18').length,
        paidRevenue: invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.amount, 0),
      });
      setInsightsRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Business insights failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunCustomerIntel = async () => {
    const contact = contacts.find((c) => c.id === intelContactId);
    if (!contact) return;
    setLoading(true);
    setError(null);
    try {
      const company = companies.find((c) => c.id === contact.companyId);
      const relDeals = deals.filter((d) => d.contactId === contact.id || d.companyId === contact.companyId);
      const relActs = activities.filter((a) => a.entityId === contact.id || a.entityId === contact.companyId);
      const res = await aiClient.customerIntelligence({
        contact,
        company,
        deals: relDeals,
        activities: relActs,
      });
      setIntelRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Customer intelligence analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeSentiment = async () => {
    if (!sentimentInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const contact = contacts.find((c) => c.id === intelContactId);
      const res = await aiClient.analyzeSentiment(sentimentInput, contact?.name);
      setSentimentRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sentiment analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Tool Selector */}
      <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-3 flex flex-wrap items-center gap-1.5">
        {[
          { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
          { id: 'scoring', label: 'Lead Scoring', icon: Sparkles },
          { id: 'email', label: 'Email Studio', icon: Mail },
          { id: 'meeting', label: 'Meeting Summarizer', icon: FileText },
          { id: 'content', label: 'Content Studio', icon: Cpu },
          { id: 'insights', label: 'Business Insights', icon: Lightbulb },
          { id: 'intelligence', label: 'Customer Intelligence', icon: UserCheck },
          { id: 'nl-entry', label: 'NL Quick Entry', icon: Wand2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as StudioTab);
                setError(null);
              }}
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs transition-colors whitespace-nowrap ${
                active
                  ? 'text-[#09090B] font-semibold'
                  : 'text-zinc-400 hover:text-[#F5F2EB] hover:bg-white/[0.04] font-medium'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="ai-studio-active-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-[#D4AF37] rounded-lg"
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* 1. AI CRM Assistant */}
      {tab === 'assistant' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl flex flex-col h-[62vh]">
          <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2EB]">AI Revenue & CRM Assistant</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Query leads, deal velocity, overdue tasks, and revenue risks in natural language.
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              {[
                'Which deals need urgent attention?',
                'Summarize our top 3 leads',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setChatInput(preset)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-[#17171D] border border-white/[0.08] text-zinc-300 hover:border-[#D4AF37]/40"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F5F2EB]'
                      : 'bg-[#17171D] border border-white/[0.07] text-zinc-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <p className="text-xs text-zinc-400 animate-pulse">Analyzing workspace CRM snapshot...</p>
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-4 border-t border-white/[0.08] flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask anything about your leads, deals, invoices, or tasks..."
              className={inputClass}
            />
            <button type="submit" disabled={loading || !chatInput.trim()} className={primaryBtnClass}>
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. AI Natural Language Data Entry */}
      {tab === 'nl-entry' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2EB]">Natural Language CRM Entry</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Describe a meeting, prospect, or deal in plain English. Review and confirm extracted fields before saving.
            </p>
          </div>
          <textarea
            rows={4}
            value={nlText}
            onChange={(e) => setNlText(e.target.value)}
            className={inputClass}
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleExtractNL} disabled={loading} className={primaryBtnClass}>
              <Wand2 className="w-3.5 h-3.5" />
              <span>{loading ? 'Extracting Structure...' : 'Extract Structured Records'}</span>
            </button>
            {nlSavedMsg && <span className="text-xs text-emerald-400">{nlSavedMsg}</span>}
          </div>

          {nlResult && (
            <div className="p-5 rounded-xl bg-[#16140E] border border-[#D4AF37]/35 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#E7C873]">Confirmation Required Before Saving</p>
                <span className="text-zinc-400">{nlResult.confidenceNote}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.07] space-y-1">
                  <p className="text-zinc-400 font-semibold">Lead Record</p>
                  <p className="text-[#F5F2EB] font-medium">{nlResult.lead.name || '—'}</p>
                  <p className="text-zinc-400">
                    {nlResult.lead.title} · {nlResult.lead.companyName}
                  </p>
                  <p className="font-mono-tabular text-[#E7C873]">
                    {formatCurrency(nlResult.lead.estimatedValue)} · {nlResult.lead.priority} Priority
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.07] space-y-1">
                  <p className="text-zinc-400 font-semibold">Pipeline Deal</p>
                  <p className="text-[#F5F2EB] font-medium">{nlResult.deal.title || '—'}</p>
                  <p className="text-zinc-400">Stage: {nlResult.deal.stage}</p>
                  <p className="font-mono-tabular text-[#E7C873]">
                    {formatCurrency(nlResult.deal.value)} · Closes in {nlResult.deal.closeInDays}d
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#09090B] border border-white/[0.07] space-y-1">
                  <p className="text-zinc-400 font-semibold">Follow-Up Task</p>
                  <p className="text-[#F5F2EB] font-medium">{nlResult.task.title || '—'}</p>
                  <p className="text-zinc-400">
                    Due in {nlResult.task.dueInDays} days · {nlResult.task.priority}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNlResult(null)} className={secondaryBtnClass}>
                  Discard
                </button>
                <button type="button" onClick={confirmSaveNLExtraction} className={primaryBtnClass}>
                  Confirm & Save to Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. AI Meeting Summarizer */}
      {tab === 'meeting' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2EB]">AI Meeting Summarizer</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Convert raw call notes or transcripts into structured decisions, client sentiment, and confirmable tasks.
            </p>
          </div>
          <textarea
            rows={5}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            className={inputClass}
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleSummarizeMeeting} disabled={loading} className={primaryBtnClass}>
              <FileText className="w-3.5 h-3.5" />
              <span>{loading ? 'Summarizing...' : 'Summarize & Extract Actions'}</span>
            </button>
            {tasksCreatedMsg && <span className="text-xs text-emerald-400">{tasksCreatedMsg}</span>}
          </div>

          {meetingRes && (
            <div className="p-5 rounded-xl bg-[#09090B] border border-[#D4AF37]/30 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[#E7C873]">Executive Summary</p>
                <StatusText
                  label={`Sentiment: ${meetingRes.sentiment}`}
                  tone={
                    meetingRes.sentiment === 'Positive'
                      ? 'emerald'
                      : meetingRes.sentiment === 'Negative'
                        ? 'crimson'
                        : 'amber'
                  }
                />
              </div>
              <p className="text-zinc-200 leading-relaxed">{meetingRes.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
                <div>
                  <p className="font-semibold text-zinc-300 mb-1.5">Key Decisions</p>
                  <ul className="space-y-1 text-zinc-400">
                    {meetingRes.decisions.map((d, i) => (
                      <li key={i}>· {d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-zinc-300 mb-1.5">Extracted Action Items</p>
                  <ul className="space-y-1.5 text-zinc-300">
                    {meetingRes.actionItems.map((a, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span>0{i + 1}. {a.title}</span>
                        <span className="text-zinc-500 font-mono-tabular shrink-0">+{a.dueInDays}d</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={confirmCreateMeetingTasks} className={primaryBtnClass}>
                  Confirm & Create {meetingRes.actionItems.length} Tasks
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. AI Email Generator */}
      {tab === 'email' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2EB]">Personalized Sales Email Generator</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Draft context-aware client outreach grounded in contact history and active deal terms.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Recipient Contact</label>
              <select
                value={selectedContactId}
                onChange={(e) => setSelectedContactId(e.target.value)}
                className={inputClass}
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.title})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Email Purpose</label>
              <input
                type="text"
                value={emailPurpose}
                onChange={(e) => setEmailPurpose(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <button type="button" onClick={handleGenerateEmail} disabled={loading} className={primaryBtnClass}>
            <Mail className="w-3.5 h-3.5" />
            <span>{loading ? 'Composing...' : 'Generate Personalized Email'}</span>
          </button>

          {emailResult && (
            <div className="p-5 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-3 text-xs">
              <p className="font-semibold text-[#E7C873]">Subject: {emailResult.subject}</p>
              <p className="whitespace-pre-wrap text-zinc-200 leading-relaxed">{emailResult.body}</p>
              <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`Subject: ${emailResult.subject}\n\n${emailResult.body}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className={secondaryBtnClass}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Draft'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addActivity({
                      entityType: 'Contact',
                      entityId: selectedContactId,
                      kind: 'Email',
                      summary: `Logged outbound AI email: "${emailResult.subject}"`,
                    });
                    setEmailResult(null);
                  }}
                  className={primaryBtnClass}
                >
                  Confirm & Log Sent Email
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. AI Content Studio */}
      {tab === 'content' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2EB]">AI Marketing & Content Studio</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Produce executive LinkedIn thought leadership, campaign announcements, and client nurture copy.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Channel / Format</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value)} className={inputClass}>
                <option value="LinkedIn Executive Post">LinkedIn Executive Post</option>
                <option value="Client Newsletter Intro">Client Newsletter Intro</option>
                <option value="Product Launch Announcement">Product Launch Announcement</option>
                <option value="Outbound Cold Sequence">Outbound Cold Sequence</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Target Audience</label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Topic or Offer</label>
            <textarea
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="button" onClick={handleGenerateContent} disabled={loading} className={primaryBtnClass}>
            <Cpu className="w-3.5 h-3.5" />
            <span>{loading ? 'Generating...' : 'Generate Campaign Copy'}</span>
          </button>

          {contentRes && (
            <div className="p-5 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-3 text-xs">
              <p className="text-sm font-semibold text-[#E7C873]">{contentRes.headline}</p>
              <p className="whitespace-pre-wrap text-zinc-200 leading-relaxed">{contentRes.content}</p>
              <p className="text-zinc-400">
                {contentRes.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' · ')}
              </p>
              <p className="text-[#F5F2EB] font-medium">CTA: {contentRes.callToAction}</p>
            </div>
          )}
        </div>
      )}

      {/* 6. AI Lead Scoring */}
      {tab === 'scoring' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F2EB]">AI Lead Scoring & Priority Engine</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Evaluate any active lead with Gemini to calculate conversion readiness, rationale, and next actions.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className={labelClass}>Select Lead to Score</label>
              <select
                value={selectedLeadId}
                onChange={(e) => {
                  setSelectedLeadId(e.target.value);
                  setLeadScoreRes(null);
                }}
                className={inputClass}
              >
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} — {l.companyName} (Current: {l.score})
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={handleScoreSelectedLead} disabled={loading} className={primaryBtnClass}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loading ? 'Evaluating...' : 'Analyze Lead Score'}</span>
            </button>
          </div>

          {leadScoreRes && (
            <div className="p-5 rounded-xl bg-[#09090B] border border-[#D4AF37]/35 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[#E7C873]">
                  Recommended Score: {leadScoreRes.score}/100 · {leadScoreRes.tier}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    updateLead(selectedLeadId, {
                      score: leadScoreRes.score,
                      scoreReasoning: `${leadScoreRes.tier}: ${leadScoreRes.reasons.join(' ')}`,
                    });
                    setLeadScoreRes(null);
                  }}
                  className={primaryBtnClass}
                >
                  Confirm & Apply Score
                </button>
              </div>
              <div className="space-y-1 text-zinc-300">
                {leadScoreRes.reasons.map((r, i) => (
                  <p key={i}>· {r}</p>
                ))}
              </div>
              <div className="pt-2 border-t border-white/[0.06] text-zinc-400">
                <span className="font-semibold text-zinc-200">Next Actions:</span>{' '}
                {leadScoreRes.nextActions.join(' · ')}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. AI Business Insights */}
      {tab === 'insights' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2EB]">AI Business Intelligence & Recommendations</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Synthesize revenue risks, conversion bottlenecks, and growth levers across your workspace.
              </p>
            </div>
            <button type="button" onClick={handleGenerateInsights} disabled={loading} className={primaryBtnClass}>
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{loading ? 'Analyzing...' : 'Generate Strategic Insights'}</span>
            </button>
          </div>

          {insightsRes ? (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-[#E7C873]">{insightsRes.headline}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {insightsRes.insights.map((ins, i) => (
                  <div key={i} className="p-4 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F5F2EB]">{ins.title}</span>
                      <span className="text-[#D4AF37]">{ins.category}</span>
                    </div>
                    <p className="text-zinc-400">{ins.impact}</p>
                    <p className="text-emerald-400 pt-1">Recommendation: {ins.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Click "Generate Strategic Insights" to run an executive diagnostic across your open pipeline and revenue.
            </p>
          )}
        </div>
      )}

      {/* 8. Customer Intelligence & Sentiment */}
      {tab === 'intelligence' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#F5F2EB]">Account & Customer Intelligence</h2>
            <div>
              <label className={labelClass}>Target Contact / Account</label>
              <select
                value={intelContactId}
                onChange={(e) => setIntelContactId(e.target.value)}
                className={inputClass}
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.title})
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={handleRunCustomerIntel} disabled={loading} className={primaryBtnClass}>
              <UserCheck className="w-3.5 h-3.5" />
              <span>{loading ? 'Analyzing Account...' : 'Run Customer Intelligence'}</span>
            </button>
            {intelRes && (
              <div className="p-4 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-2.5 text-xs">
                <p className="text-zinc-200 leading-relaxed">{intelRes.executiveSummary}</p>
                <p className="text-emerald-400">Buying Signals: {intelRes.buyingSignals.join(' · ')}</p>
                <p className="text-amber-400">Risks: {intelRes.riskFactors.join(' · ')}</p>
                <p className="text-[#E7C873] font-medium">Next Best Move: {intelRes.nextBestMove}</p>
              </div>
            )}
          </div>

          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#F5F2EB]">Customer Sentiment Analyzer</h2>
            <textarea
              rows={4}
              value={sentimentInput}
              onChange={(e) => setSentimentInput(e.target.value)}
              className={inputClass}
              placeholder="Paste a client email reply or call note..."
            />
            <button type="button" onClick={handleAnalyzeSentiment} disabled={loading} className={secondaryBtnClass}>
              <span>{loading ? 'Detecting Tone...' : 'Analyze Sentiment'}</span>
            </button>
            {sentimentRes && (
              <div className="p-4 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <StatusText
                    label={`Sentiment: ${sentimentRes.sentiment}`}
                    tone={
                      sentimentRes.sentiment === 'Positive'
                        ? 'emerald'
                        : sentimentRes.sentiment === 'Negative'
                          ? 'crimson'
                          : 'amber'
                    }
                  />
                  <span className="font-mono-tabular text-zinc-400">{sentimentRes.confidence}% confidence</span>
                </div>
                <p className="text-zinc-300">Drivers: {sentimentRes.keyDrivers.join(' · ')}</p>
                <p className="text-[#E7C873]">Recommended Tone: {sentimentRes.recommendedResponseTone}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
