import React, { useEffect, useState } from 'react';
import { ArrowRight, FileCheck2, GitBranch, History, Layers, Play, Plus, Sparkles } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { WorkflowRule } from '../../types/crm';
import {
  Modal,
  StatusText,
  formatDateTime,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

const TRIGGERS: WorkflowRule['trigger'][] = [
  'Lead Created',
  'Lead Qualified',
  'Deal Stage Changed',
  'Task Overdue',
  'Invoice Overdue',
];

const WORKFLOW_TEMPLATES: Array<{
  name: string;
  trigger: WorkflowRule['trigger'];
  condition: string;
  action: string;
  category: string;
}> = [
  {
    name: 'VIP Inbound Lead Fast-Track',
    trigger: 'Lead Created',
    condition: 'Estimated Value >= $40,000',
    action: 'Assign senior Account Executive & schedule 24h discovery call',
    category: 'Lead Routing',
  },
  {
    name: 'Instant Proposal Follow-Up Cadence',
    trigger: 'Deal Stage Changed',
    condition: 'Stage = Proposal Sent',
    action: 'Create 3-day executive follow-up task and notify owner',
    category: 'Pipeline Velocity',
  },
  {
    name: 'Overdue Invoice Concierge Escalation',
    trigger: 'Invoice Overdue',
    condition: 'Days Overdue >= 5',
    action: 'Create billing escalation task for account owner',
    category: 'Revenue Operations',
  },
  {
    name: 'Overdue Task Recovery Alert',
    trigger: 'Task Overdue',
    condition: 'Priority = High',
    action: 'Flag workspace manager & reschedule follow-up queue',
    category: 'SLA Governance',
  },
];

export function WorkflowsView({
  initialTab = 'workflows',
}: {
  initialTab?: 'workflows' | 'builder' | 'templates' | 'history';
}) {
  const { workflows, workflowLogs, toggleWorkflow, addWorkflow, runWorkflowManually } = useCRM();
  const [tab, setTab] = useState<'workflows' | 'builder' | 'templates' | 'history'>(initialTab);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [form, setForm] = useState({
    name: '',
    trigger: 'Lead Qualified' as WorkflowRule['trigger'],
    condition: 'Estimated Value >= $25,000',
    action: 'Assign senior rep & create 48h discovery call task',
  });

  // Visual builder state
  const [builderName, setBuilderName] = useState('Executive Deal Escalation Flow');
  const [builderTrigger, setBuilderTrigger] = useState<WorkflowRule['trigger']>('Deal Stage Changed');
  const [builderCondition, setBuilderCondition] = useState('Deal Value >= $50,000 & Stage = Negotiation');
  const [builderAction, setBuilderAction] = useState('Notify Managing Partner & create MSA review task');
  const [builderSavedNotice, setBuilderSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addWorkflow({ ...form, active: true });
    setModalOpen(false);
  };

  const handleSaveBuilder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!builderName.trim()) return;
    addWorkflow({
      name: builderName.trim(),
      trigger: builderTrigger,
      condition: builderCondition,
      action: builderAction,
      active: true,
    });
    setBuilderSavedNotice(true);
    setTimeout(() => setBuilderSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#09090B] border border-white/[0.08] rounded-lg self-start">
          {[
            { id: 'workflows', label: 'Active Rules', icon: GitBranch },
            { id: 'builder', label: 'Visual Builder', icon: Layers },
            { id: 'templates', label: 'Templates', icon: FileCheck2 },
            { id: 'history', label: 'Execution History', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                  active ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              name: '',
              trigger: 'Lead Qualified',
              condition: 'Estimated Value >= $25,000',
              action: 'Assign senior rep & create 48h discovery call task',
            });
            setModalOpen(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Automation Rule</span>
        </button>
      </div>

      {/* Rules Grid */}
      {tab === 'workflows' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="bg-[#111115] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-[#17171D] border border-[#D4AF37]/25 text-[#E7C873]">
                      <GitBranch className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#F5F2EB]">{wf.name}</h3>
                      <p className="text-[11px] text-zinc-500">Trigger: {wf.trigger}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWorkflow(wf.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      wf.active
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-zinc-900 border-white/[0.08] text-zinc-400'
                    }`}
                  >
                    {wf.active ? 'Enabled' : 'Paused'}
                  </button>
                </div>

                <div className="space-y-1 text-xs text-zinc-300 pt-1">
                  <p>
                    <span className="text-zinc-500">Condition:</span> {wf.condition}
                  </p>
                  <p>
                    <span className="text-zinc-500">Action:</span> {wf.action}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-mono-tabular">
                  {wf.executionsCount} runs {wf.lastRunAt ? `· Last ${formatDateTime(wf.lastRunAt)}` : ''}
                </span>
                <button type="button" onClick={() => runWorkflowManually(wf.id)} className={secondaryBtnClass}>
                  <Play className="w-3 h-3" />
                  <span>Run Now</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Visual Workflow Builder */}
      {tab === 'builder' && (
        <form onSubmit={handleSaveBuilder} className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2EB]">Visual Workflow Builder</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure Trigger → Condition → Action nodes and publish directly to your workspace automation engine.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {builderSavedNotice && <span className="text-xs text-emerald-400">Published to Active Rules</span>}
              <button type="submit" className={primaryBtnClass}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Publish Workflow</span>
              </button>
            </div>
          </div>

          <div>
            <label className={labelClass}>Workflow Name</label>
            <input
              type="text"
              required
              value={builderName}
              onChange={(e) => setBuilderName(e.target.value)}
              className={`${inputClass} max-w-md`}
            />
          </div>

          {/* Interactive Node Canvas */}
          <div className="p-6 rounded-xl bg-[#09090B] border border-white/[0.07] flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
            <div className="flex-1 p-4 rounded-xl bg-[#111115] border border-[#D4AF37]/40 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">01 · Trigger Node</p>
              <select
                value={builderTrigger}
                onChange={(e) => setBuilderTrigger(e.target.value as WorkflowRule['trigger'])}
                className={inputClass}
              >
                {TRIGGERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <ArrowRight className="w-5 h-5 text-[#D4AF37] shrink-0 self-center rotate-90 lg:rotate-0" />

            <div className="flex-1 p-4 rounded-xl bg-[#111115] border border-white/15 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E7C873]">02 · Condition Filter</p>
              <input
                type="text"
                value={builderCondition}
                onChange={(e) => setBuilderCondition(e.target.value)}
                className={inputClass}
              />
            </div>

            <ArrowRight className="w-5 h-5 text-[#D4AF37] shrink-0 self-center rotate-90 lg:rotate-0" />

            <div className="flex-1 p-4 rounded-xl bg-[#111115] border border-emerald-500/35 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">03 · Automated Action</p>
              <input
                type="text"
                value={builderAction}
                onChange={(e) => setBuilderAction(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </form>
      )}

      {/* Templates Library */}
      {tab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKFLOW_TEMPLATES.map((tpl) => (
            <div key={tpl.name} className="bg-[#111115] border border-white/[0.08] rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium text-[#D4AF37]">{tpl.category}</p>
                  <h3 className="text-sm font-semibold text-[#F5F2EB] mt-0.5">{tpl.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addWorkflow({
                      name: tpl.name,
                      trigger: tpl.trigger,
                      condition: tpl.condition,
                      action: tpl.action,
                      active: true,
                    });
                    setTab('workflows');
                  }}
                  className={secondaryBtnClass}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Use Template</span>
                </button>
              </div>
              <p className="text-xs text-zinc-400">
                When <span className="text-zinc-200">{tpl.trigger}</span> and{' '}
                <span className="text-zinc-200">{tpl.condition}</span> → {tpl.action}.
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Execution History */}
      {(tab === 'history' || tab === 'workflows') && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08]">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Automation Execution History</h3>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {workflowLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-medium text-[#F5F2EB]">
                    {log.workflowName} <span className="text-zinc-500 font-normal">· {log.entityLabel}</span>
                  </p>
                  <p className="text-zinc-400 mt-0.5">{log.details}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <StatusText label={log.outcome} tone={log.outcome === 'Executed' ? 'emerald' : 'neutral'} />
                  <span className="text-[11px] text-zinc-500 font-mono-tabular">{formatDateTime(log.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Workflow Automation">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={labelClass}>Rule Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Executive Alert for Large Proposals"
            />
          </div>
          <div>
            <label className={labelClass}>Trigger Event</label>
            <select
              value={form.trigger}
              onChange={(e) => setForm({ ...form, trigger: e.target.value as WorkflowRule['trigger'] })}
              className={inputClass}
            >
              {TRIGGERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Condition</label>
            <input
              type="text"
              required
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Automated Action</label>
            <input
              type="text"
              required
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Workflow
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
