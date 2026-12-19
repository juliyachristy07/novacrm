import React, { useState } from 'react';
import { Plus, Shield } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Role } from '../../types/crm';
import { GoldProgressBar, SpotlightCard } from '../ui/MotionPrimitives';
import {
  Avatar,
  Modal,
  StatusText,
  formatCurrency,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

const ROLES: Role[] = ['Owner', 'Admin', 'Manager', 'Sales Rep'];

export function TeamView() {
  const { team, deals, leads, currentWorkspace, inviteMember, updateMemberRole } = useCRM();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'Sales Rep' as Role, title: '' });

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    inviteMember(form.name.trim(), form.email.trim(), form.role, form.title.trim() || 'Account Executive');
    setForm({ name: '', email: '', role: 'Sales Rep', title: '' });
    setInviteOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div>
          <h2 className="text-sm font-semibold text-[#F5F2EB]">{currentWorkspace.name} · Workspace Team</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Role-based access control and individual quota performance for {team.length} workspace members.
          </p>
        </div>
        <button type="button" onClick={() => setInviteOpen(true)} className={primaryBtnClass}>
          <Plus className="w-3.5 h-3.5" />
          <span>Invite Team Member</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {team.map((member, idx) => {
          const memberDeals = deals.filter((d) => d.ownerId === member.id);
          const openPipeline = memberDeals.filter((d) => d.status === 'Open').reduce((s, d) => s + d.value, 0);
          const memberLeads = leads.filter((l) => l.ownerId === member.id).length;
          const coveragePct = member.monthlyQuota > 0 ? Math.min(100, Math.round((openPipeline / member.monthlyQuota) * 100)) : 0;

          return (
            <SpotlightCard key={member.id} delay={idx * 0.05} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={member.avatar} name={member.name} size="lg" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F5F2EB] truncate">{member.name}</h3>
                    <p className="text-xs text-zinc-400 truncate">{member.title}</p>
                    <p className="text-[11px] text-zinc-500 truncate">{member.email}</p>
                  </div>
                </div>
                <StatusText
                  label={member.status}
                  tone={member.status === 'Active' ? 'emerald' : 'amber'}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/[0.07] text-xs">
                <div>
                  <p className="text-[11px] text-zinc-500">Assigned Leads</p>
                  <p className="font-mono-tabular font-semibold text-[#F5F2EB] mt-0.5">{memberLeads}</p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500">Open Pipeline</p>
                  <p className="font-mono-tabular font-semibold text-[#E7C873] mt-0.5">
                    {formatCurrency(openPipeline)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500">Monthly Quota</p>
                  <p className="font-mono-tabular text-zinc-300 mt-0.5">{formatCurrency(member.monthlyQuota)}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-500">Quota Coverage</span>
                  <span className="font-mono-tabular text-[#E7C873]">{coveragePct}%</span>
                </div>
                <GoldProgressBar percent={coveragePct} />
              </div>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Workspace Role</span>
                </span>
                <select
                  value={member.role}
                  onChange={(e) => updateMemberRole(member.id, e.target.value as Role)}
                  className="bg-[#09090B] border border-white/[0.08] rounded-md px-2.5 py-1 text-xs text-[#F5F2EB]"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </SpotlightCard>
          );
        })}
      </div>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Workspace Collaborator">
        <form onSubmit={handleInvite} className="space-y-4">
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
            <label className={labelClass}>Work Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Role Permission</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                className={inputClass}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Job Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
                placeholder="Account Executive"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInviteOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Send Invitation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
