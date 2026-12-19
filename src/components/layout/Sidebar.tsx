import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  Clock,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  GitBranch,
  History,
  Kanban,
  LayoutDashboard,
  Lightbulb,
  Mail,
  Mic,
  Package,
  Plug,
  Plus,
  Receipt,
  Settings,
  Sparkles,
  Target,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { NavModule } from '../../types/crm';
import { LUXURY_EASE } from '../ui/MotionPrimitives';
import { Avatar } from '../ui/Primitives';

interface NavGroup {
  label: string;
  items: Array<{ id: NavModule; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'leads', label: 'Leads', icon: Target },
      { id: 'contacts', label: 'Contacts', icon: UserCheck },
      { id: 'companies', label: 'Companies', icon: Building2 },
      { id: 'deals', label: 'Deals', icon: Kanban },
      { id: 'activities', label: 'Activities', icon: Activity },
      { id: 'tasks', label: 'Tasks', icon: CheckSquare },
      { id: 'calendar', label: 'Calendar', icon: Calendar },
      { id: 'follow-ups', label: 'Follow-ups', icon: Clock },
    ],
  },
  {
    label: 'AI Intelligence',
    items: [
      { id: 'ai-assistant', label: 'AI Assistant', icon: Bot },
      { id: 'ai-scoring', label: 'AI Lead Scoring', icon: Sparkles },
      { id: 'ai-email', label: 'AI Email Studio', icon: Mail },
      { id: 'ai-meeting', label: 'Meeting Summarizer', icon: Mic },
      { id: 'ai-content', label: 'AI Content Studio', icon: FileSpreadsheet },
      { id: 'ai-insights', label: 'AI Business Insights', icon: Lightbulb },
      { id: 'ai-intelligence', label: 'Customer Intelligence', icon: UserCheck },
    ],
  },
  {
    label: 'Automation',
    items: [
      { id: 'workflows', label: 'Workflows', icon: GitBranch },
      { id: 'workflow-templates', label: 'Templates', icon: FileCheck2 },
      { id: 'workflow-history', label: 'Execution History', icon: History },
    ],
  },
  {
    label: 'Business',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'documents', label: 'Documents', icon: FolderOpen },
      { id: 'proposals', label: 'Proposals', icon: FileSpreadsheet },
      { id: 'invoices', label: 'Invoices', icon: Receipt },
      { id: 'products', label: 'Products & Services', icon: Package },
      { id: 'team', label: 'Team Management', icon: Users },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { id: 'integrations', label: 'Integrations', icon: Plug },
      { id: 'billing', label: 'Billing', icon: CreditCard },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'profile', label: 'My Profile', icon: UserCircle },
    ],
  },
];

export function Sidebar({
  activeModule,
  onSelectModule,
  mobileOpen,
  onCloseMobile,
  onOpenWorkspaceSetup,
}: {
  activeModule: NavModule;
  onSelectModule: (m: NavModule) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenWorkspaceSetup: () => void;
}) {
  const { state, currentWorkspace, currentUser, team, switchWorkspace, switchUser } = useCRM();
  const [wsDropdown, setWsDropdown] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0D0D0D] border-r border-[#292929] w-64 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#292929] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
            <rect x="2" y="2" width="20" height="20" rx="4" stroke="#D4AF37" strokeWidth="1.5" />
            <path
              d="M7.5 16.5V7.5L16.5 16.5V7.5"
              stroke="#F5D76E"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-base font-bold tracking-[0.06em] text-white whitespace-nowrap">
            NOVACRM
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#A1A1AA] hover:text-white rounded-md"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="px-3 pt-3 pb-2 relative shrink-0">
        <button
          type="button"
          onClick={() => setWsDropdown((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#171717] border border-[#292929] hover:border-[#D4AF37]/45 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {currentWorkspace.logoDataUrl ? (
              <img
                src={currentWorkspace.logoDataUrl}
                alt={currentWorkspace.name}
                className="w-6 h-6 rounded-md object-cover shrink-0"
              />
            ) : (
              <div className="w-6 h-6 rounded-md bg-[#1D1D1D] border border-[#D4AF37]/30 text-[#F5D76E] text-[10px] font-bold flex items-center justify-center shrink-0">
                {currentWorkspace.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{currentWorkspace.name}</p>
              <p className="text-[11px] text-[#A1A1AA] truncate">{currentWorkspace.plan} Workspace</p>
            </div>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#A1A1AA] shrink-0 transition-transform duration-200 ${
              wsDropdown ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence>
          {wsDropdown && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: LUXURY_EASE }}
              className="absolute left-3 right-3 top-full mt-1 z-30 bg-[#171717] border border-[#292929] rounded-lg shadow-2xl py-1"
            >
              {state.workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setWsDropdown(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                    ws.id === currentWorkspace.id
                      ? 'text-[#F5D76E] bg-[#D4AF37]/10 font-medium'
                      : 'text-zinc-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <span className="text-[10px] text-[#A1A1AA] shrink-0 ml-2">{ws.plan}</span>
                </button>
              ))}
              <div className="border-t border-[#292929] mt-1 pt-1 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setWsDropdown(false);
                    onCloseMobile();
                    onOpenWorkspaceSetup();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-[#D4AF37] hover:bg-white/[0.05] rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create / Join Workspace</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A1A1AA]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectModule(item.id);
                      onCloseMobile();
                    }}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12.5px] transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'text-[#F5D76E] font-semibold'
                        : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.03] font-medium'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="sidebar-active-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-[#D4AF37]/12 border border-[#D4AF37]/30"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`relative z-10 w-3.5 h-3.5 shrink-0 ${active ? 'text-[#D4AF37]' : 'text-zinc-500'}`}
                    />
                    <span className="relative z-10 truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Active User & Role Switcher */}
      <div className="p-3 border-t border-[#292929] relative shrink-0">
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
        >
          <Avatar src={currentUser?.avatar} name={currentUser?.name || 'User'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white truncate">{currentUser?.name}</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">
              {currentUser?.role} · {currentUser?.title}
            </p>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#A1A1AA] shrink-0 transition-transform duration-200 ${
              userMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence>
          {userMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: LUXURY_EASE }}
              className="absolute left-3 right-3 bottom-full mb-1 z-30 bg-[#171717] border border-[#292929] rounded-lg shadow-2xl py-1"
            >
              <p className="px-3 py-1.5 text-[11px] text-[#A1A1AA] border-b border-[#292929]">
                Switch Active Member
              </p>
              {team.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    switchUser(member.id);
                    setUserMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between cursor-pointer ${
                    member.id === currentUser?.id
                      ? 'text-[#F5D76E] bg-[#D4AF37]/10 font-medium'
                      : 'text-zinc-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="truncate">{member.name}</span>
                  <span className="text-[11px] text-[#A1A1AA] ml-2 shrink-0">{member.role}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
