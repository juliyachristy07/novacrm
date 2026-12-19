import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Building2, Check, KeyRound, Plus, Trash2, Upload, Users } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Role } from '../../types/crm';
import { LUXURY_EASE } from '../ui/MotionPrimitives';
import { inputClass, labelClass, primaryBtnClass, secondaryBtnClass } from '../ui/Primitives';

interface WorkspaceSetupProps {
  ownerDraft?: { name: string; email: string };
  onComplete: () => void;
  onCancel?: () => void;
}

export function WorkspaceSetup({ ownerDraft, onComplete, onCancel }: WorkspaceSetupProps) {
  const { completeWorkspaceSetup, joinWorkspaceByCode, state } = useCRM();
  const [tab, setTab] = useState<'create' | 'join'>('create');

  // Create form
  const [workspaceName, setWorkspaceName] = useState('');
  const [businessType, setBusinessType] = useState('B2B SaaS & Technology');
  const [teamSize, setTeamSize] = useState('2-10');
  const [currency, setCurrency] = useState('USD');
  const [timeZone, setTimeZone] = useState('America/New_York');
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [invites, setInvites] = useState<Array<{ name: string; email: string; role: Role }>>([
    { name: '', email: '', role: 'Sales Rep' },
  ]);

  // Join form
  const [inviteCode, setInviteCode] = useState('AURELIA-2026');
  const [joinName, setJoinName] = useState(ownerDraft?.name || '');
  const [joinEmail, setJoinEmail] = useState(ownerDraft?.email || '');
  const [error, setError] = useState<string | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!workspaceName.trim()) {
      setError('Enter a workspace name to continue.');
      return;
    }
    completeWorkspaceSetup({
      ownerName: ownerDraft?.name || 'Workspace Owner',
      ownerEmail: ownerDraft?.email || 'owner@novacrm.io',
      workspaceName: workspaceName.trim(),
      businessType,
      teamSize,
      currency,
      timeZone,
      logoDataUrl,
      invites,
    });
    onComplete();
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const ok = joinWorkspaceByCode(inviteCode, joinName.trim() || 'New Member', joinEmail.trim() || 'member@novacrm.io');
    if (!ok) {
      setError('Invalid workspace invite code. Try AURELIA-2026 or VANGUARD-2026.');
      return;
    }
    onComplete();
  };

  return (
    <div className="min-h-screen bg-[#090909] luxury-canvas-grid text-white p-4 sm:p-8 flex flex-col justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: LUXURY_EASE }}
        className="max-w-2xl w-full mx-auto rounded-2xl bg-[#171717] border border-[#292929] p-6 sm:p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#292929]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">Workspace Setup</p>
            <h1 className="mt-1 text-2xl font-bold text-white">Configure your NOVACRM environment</h1>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return</span>
            </button>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#1D1D1D] border border-[#292929] my-6">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab('create');
            }}
            className={`py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tab === 'create' ? 'bg-[#D4AF37] text-[#090909]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Create New Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab('join');
            }}
            className={`py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tab === 'join' ? 'bg-[#D4AF37] text-[#090909]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Join Existing Workspace</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/35 text-xs text-rose-300">
            {error}
          </div>
        )}

        {tab === 'create' ? (
          <form onSubmit={handleCreateSubmit} className="space-y-5">
            {/* Workspace Name & Logo */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4">
                <label className={labelClass}>Workspace Logo</label>
                <label className="flex items-center gap-3 p-2.5 rounded-lg border border-dashed border-[#292929] bg-[#1D1D1D] hover:border-[#D4AF37]/50 cursor-pointer transition-colors">
                  {logoDataUrl ? (
                    <img src={logoDataUrl} alt="Logo preview" className="w-9 h-9 rounded-md object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-md bg-[#1D1D1D] flex items-center justify-center text-[#D4AF37] shrink-0">
                      <Upload className="w-4 h-4" />
                    </div>
                  )}
                  <span className="text-xs text-[#A1A1AA] truncate">
                    {logoDataUrl ? 'Change image' : 'Upload PNG / JPG'}
                  </span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
                </label>
              </div>
              <div className="sm:col-span-8">
                <label className={labelClass}>Workspace Name</label>
                <input
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Obsidian Ventures"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Business Type</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className={inputClass}
                >
                  <option>B2B SaaS & Technology</option>
                  <option>Consulting & Advisory</option>
                  <option>Creative / Marketing Agency</option>
                  <option>Freelance Practice</option>
                  <option>Financial Services</option>
                  <option>Real Estate & Operations</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Team Size</label>
                <select value={teamSize} onChange={(e) => setTeamSize(e.target.value)} className={inputClass}>
                  <option value="Just me">Just me (Solo)</option>
                  <option value="2-10">2–10 team members</option>
                  <option value="11-50">11–50 team members</option>
                  <option value="50+">50+ team members</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Primary Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass}>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                  <option value="CAD">CAD ($) — Canadian Dollar</option>
                  <option value="AUD">AUD ($) — Australian Dollar</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Time Zone</label>
                <select value={timeZone} onChange={(e) => setTimeZone(e.target.value)} className={inputClass}>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Europe/Paris">Europe/Paris (CET)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                </select>
              </div>
            </div>

            {/* Invite Team Members */}
            <div className="pt-2 border-t border-[#292929] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Users className="w-4 h-4 text-[#D4AF37]" />
                  <span>Invite Team Members (Optional)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInvites((prev) => [...prev, { name: '', email: '', role: 'Sales Rep' }])}
                  className="text-xs text-[#D4AF37] hover:text-[#F5D76E] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add invite</span>
                </button>
              </div>

              <div className="space-y-2">
                {invites.map((inv, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={inv.name}
                      onChange={(e) =>
                        setInvites((prev) => prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)))
                      }
                      placeholder="Name"
                      className={`${inputClass} col-span-4`}
                    />
                    <input
                      type="email"
                      value={inv.email}
                      onChange={(e) =>
                        setInvites((prev) => prev.map((r, i) => (i === idx ? { ...r, email: e.target.value } : r)))
                      }
                      placeholder="colleague@company.com"
                      className={`${inputClass} col-span-5`}
                    />
                    <select
                      value={inv.role}
                      onChange={(e) =>
                        setInvites((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, role: e.target.value as Role } : r))
                        )
                      }
                      className={`${inputClass} col-span-2 px-2`}
                    >
                      <option value="Admin">Admin</option>
                      <option value="Manager">Manager</option>
                      <option value="Sales Rep">Sales Rep</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setInvites((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 p-2 text-[#A1A1AA] hover:text-rose-400 cursor-pointer"
                      aria-label="Remove invite"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button type="submit" className={`${primaryBtnClass} px-6 py-2.5`}>
                <Check className="w-4 h-4" />
                <span>Launch Workspace Dashboard</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div className="p-4 rounded-xl bg-[#1D1D1D] border border-[#292929] text-xs text-[#A1A1AA] space-y-1">
              <p className="text-white font-medium">Available workspace invite codes:</p>
              <div className="flex flex-wrap gap-3 pt-1">
                {state.workspaces.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setInviteCode(w.inviteCode || w.id)}
                    className="text-[#D4AF37] hover:text-[#F5D76E] font-mono-tabular cursor-pointer"
                  >
                    {w.inviteCode || w.id} ({w.name})
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Workspace Invite Code</label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="AURELIA-2026"
                className={`${inputClass} font-mono-tabular uppercase`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Your Full Name</label>
                <input
                  type="text"
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Your Email</label>
                <input
                  type="email"
                  required
                  value={joinEmail}
                  onChange={(e) => setJoinEmail(e.target.value)}
                  placeholder="jordan@company.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              {onCancel && (
                <button type="button" onClick={onCancel} className={secondaryBtnClass}>
                  Cancel
                </button>
              )}
              <button type="submit" className={`${primaryBtnClass} px-6 py-2.5`}>
                <span>Join Workspace</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
