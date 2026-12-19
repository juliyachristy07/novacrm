import React, { useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { CustomField } from '../../types/crm';
import {
  formatDateTime,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function SettingsView({
  initialTab = 'profile',
}: {
  initialTab?: 'profile' | 'ai' | 'pipeline' | 'integrations' | 'audit';
}) {
  const {
    currentUser,
    currentWorkspace,
    workspaceSettings,
    stages,
    customFields,
    auditLogs,
    team,
    updateCurrentUserProfile,
    updateWorkspaceSettings,
    addStage,
    deleteStage,
    addCustomField,
    deleteCustomField,
    resetDemoData,
  } = useCRM();

  const [tab, setTab] = useState<'profile' | 'ai' | 'pipeline' | 'integrations' | 'audit'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [name, setName] = useState(currentUser?.name || '');
  const [title, setTitle] = useState(currentUser?.title || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const [newStageName, setNewStageName] = useState('');
  const [newStageProb, setNewStageProb] = useState(50);

  const [cfEntity, setCfEntity] = useState<CustomField['entity']>('Lead');
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<CustomField['type']>('Text');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({ name, title, email });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'profile', label: 'Profile & Billing' },
            { id: 'ai', label: 'AI Guardrails' },
            { id: 'pipeline', label: 'Pipeline & Fields' },
            { id: 'integrations', label: 'Integrations' },
            { id: 'audit', label: 'Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-1.5 text-xs rounded-lg transition-colors ${
                tab === t.id ? 'bg-[#D4AF37] text-[#09090B] font-semibold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={resetDemoData} className={secondaryBtnClass}>
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Seed Data</span>
        </button>
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Account Profile & Security</h3>
            <div>
              <label className={labelClass}>Full Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Role Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-center justify-between pt-2">
              {savedNotice ? <span className="text-xs text-emerald-400">Profile saved</span> : <span />}
              <button type="submit" className={primaryBtnClass}>
                Save Profile
              </button>
            </div>
          </form>

          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4 text-xs">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Subscription & Workspace Plan</h3>
            <div className="p-4 rounded-lg bg-[#09090B] border border-[#D4AF37]/30 space-y-1.5">
              <p className="text-[#E7C873] font-semibold">
                {currentWorkspace.name} · {currentWorkspace.plan} Plan
              </p>
              <p className="text-zinc-400">
                Includes isolated workspace data, unlimited contacts, workflow automations, and AI Revenue Studio.
              </p>
            </div>
            <div className="space-y-2 pt-2 text-zinc-300">
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-zinc-400">Session Authentication</span>
                <span className="text-emerald-400 font-medium">Active Workspace Token</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-zinc-400">Workspace Currency</span>
                <span className="font-mono-tabular">{currentWorkspace.currency}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/[0.06]">
                <span className="text-zinc-400">Invite Code</span>
                <span className="font-mono-tabular text-[#E7C873]">{currentWorkspace.inviteCode || 'AURELIA-2026'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-zinc-400">Active Seats</span>
                <span className="font-mono-tabular">{team.length}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-5 max-w-2xl text-xs">
          <h3 className="text-sm font-semibold text-[#F5F2EB]">AI Behavior & Confirmation Guardrails</h3>
          <div>
            <label className={labelClass}>Default AI Writing Tone</label>
            <select
              value={workspaceSettings.aiTone}
              onChange={(e) =>
                updateWorkspaceSettings({ aiTone: e.target.value as 'Executive' | 'Consultative' | 'Direct' })
              }
              className={inputClass}
            >
              <option value="Executive">Executive & Polished</option>
              <option value="Consultative">Consultative & Warm</option>
              <option value="Direct">Direct & Concise</option>
            </select>
          </div>
          <label className="flex items-center justify-between py-3 border-t border-white/[0.07] cursor-pointer">
            <div>
              <p className="font-medium text-[#F5F2EB]">Require User Confirmation Before Saving AI Updates</p>
              <p className="text-zinc-400 mt-0.5">
                AI lead scores, extracted NL entries, and meeting tasks always wait for explicit user approval.
              </p>
            </div>
            <input
              type="checkbox"
              checked={workspaceSettings.requireAiConfirmation}
              onChange={(e) => updateWorkspaceSettings({ requireAiConfirmation: e.target.checked })}
              className="accent-[#D4AF37] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between py-3 border-t border-white/[0.07] cursor-pointer">
            <div>
              <p className="font-medium text-[#F5F2EB]">Automatic AI Lead Scoring Prompts</p>
              <p className="text-zinc-400 mt-0.5">Highlight newly imported leads eligible for Gemini scoring.</p>
            </div>
            <input
              type="checkbox"
              checked={workspaceSettings.autoLeadScoring}
              onChange={(e) => updateWorkspaceSettings({ autoLeadScoring: e.target.checked })}
              className="accent-[#D4AF37] w-4 h-4"
            />
          </label>
        </div>
      )}

      {tab === 'pipeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Customizable Pipeline Stages</h3>
            <div className="divide-y divide-white/[0.06]">
              {stages.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-[#F5F2EB]">{s.name}</span>
                    <span className="ml-2 text-zinc-500 font-mono-tabular">{s.probability}% win prob.</span>
                  </div>
                  {stages.length > 2 && (
                    <button
                      type="button"
                      onClick={() => deleteStage(s.id)}
                      className="text-zinc-500 hover:text-rose-400 p-1"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStageName.trim()) return;
                addStage(newStageName.trim(), newStageProb);
                setNewStageName('');
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                placeholder="New stage name"
                className={inputClass}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={newStageProb}
                onChange={(e) => setNewStageProb(Number(e.target.value))}
                className="w-24 bg-[#09090B] border border-white/[0.08] rounded-lg px-2.5 py-2 text-sm text-[#F5F2EB]"
              />
              <button type="submit" className={primaryBtnClass}>
                Add
              </button>
            </form>
          </div>

          <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#F5F2EB]">Custom CRM Fields</h3>
            <div className="divide-y divide-white/[0.06]">
              {customFields.map((cf) => (
                <div key={cf.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-[#F5F2EB]">{cf.label}</span>
                    <span className="ml-2 text-zinc-500">
                      {cf.entity} · {cf.type}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCustomField(cf.id)}
                    className="text-zinc-500 hover:text-rose-400 p-1"
                    aria-label={`Delete ${cf.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cfLabel.trim()) return;
                addCustomField(cfEntity, cfLabel.trim(), cfType);
                setCfLabel('');
              }}
              className="grid grid-cols-3 gap-2 pt-2"
            >
              <select
                value={cfEntity}
                onChange={(e) => setCfEntity(e.target.value as CustomField['entity'])}
                className={inputClass}
              >
                <option value="Lead">Lead</option>
                <option value="Contact">Contact</option>
                <option value="Deal">Deal</option>
                <option value="Company">Company</option>
              </select>
              <input
                type="text"
                value={cfLabel}
                onChange={(e) => setCfLabel(e.target.value)}
                placeholder="Field label"
                className={inputClass}
              />
              <button type="submit" className={primaryBtnClass}>
                Add Field
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl divide-y divide-white/[0.07] max-w-2xl text-xs">
          {[
            {
              key: 'emailSyncConnected' as const,
              title: 'Email Synchronization',
              desc: 'Sync outbound client threads and replies into contact timelines.',
            },
            {
              key: 'calendarSyncConnected' as const,
              title: 'Calendar Scheduling Sync',
              desc: 'Two-way sync for executive calls and discovery meetings.',
            },
            {
              key: 'slackAlertsEnabled' as const,
              title: 'Team Channel Deal Alerts',
              desc: 'Broadcast won deals and high-priority lead escalations.',
            },
          ].map((item) => {
            const enabled = workspaceSettings[item.key];
            return (
              <div key={item.key} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#F5F2EB]">{item.title}</p>
                  <p className="text-zinc-400 mt-0.5">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateWorkspaceSettings({ [item.key]: !enabled })}
                  className={enabled ? secondaryBtnClass : primaryBtnClass}
                >
                  {enabled ? 'Connected' : 'Connect'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl divide-y divide-white/[0.06] text-xs">
          {auditLogs.map((log) => {
            const actor = team.find((m) => m.id === log.actorId);
            return (
              <div key={log.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[#F5F2EB] font-medium">
                    {log.action} <span className="text-zinc-400 font-normal">· {log.target}</span>
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Actor: {actor?.name || 'Workspace User'}</p>
                </div>
                <span className="font-mono-tabular text-[11px] text-zinc-500 shrink-0">
                  {formatDateTime(log.timestamp)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
