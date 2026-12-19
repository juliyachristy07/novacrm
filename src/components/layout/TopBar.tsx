import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Building2,
  CheckCheck,
  ChevronDown,
  HelpCircle,
  Kanban,
  LogOut,
  Menu,
  Plus,
  Search,
  Sparkles,
  Target,
  UserCheck,
  UserCircle,
  Wand2,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { NavModule } from '../../types/crm';
import { LUXURY_EASE } from '../ui/MotionPrimitives';
import { Avatar, Modal, formatDateTime, primaryBtnClass, secondaryBtnClass } from '../ui/Primitives';

const MODULE_LABELS: Record<NavModule, string> = {
  dashboard: 'Executive Dashboard',
  leads: 'Lead Management',
  contacts: 'Contacts Directory',
  companies: 'Companies',
  deals: 'Deals & Sales Pipeline',
  activities: 'Activities Timeline',
  tasks: 'Task Queue',
  calendar: 'Schedule & Calendar',
  'follow-ups': 'Priority Follow-ups',
  'ai-assistant': 'AI Assistant',
  'ai-scoring': 'AI Lead Scoring',
  'ai-email': 'AI Email Studio',
  'ai-meeting': 'Meeting Summarizer',
  'ai-content': 'AI Content Studio',
  'ai-insights': 'AI Business Insights',
  'ai-intelligence': 'Customer Intelligence',
  workflows: 'Workflows & Rules',
  'workflow-templates': 'Workflow Templates',
  'workflow-history': 'Execution History',
  analytics: 'Analytics & Reports',
  documents: 'Documents Vault',
  proposals: 'Proposals',
  invoices: 'Invoices',
  products: 'Products & Services',
  team: 'Team Management',
  integrations: 'Integrations',
  billing: 'Plan & Billing',
  settings: 'Workspace Settings',
  profile: 'My Profile',
};

export function TopBar({
  activeModule,
  onSelectModule,
  onOpenMobileNav,
  onOpenNLEntry,
  onOpenWorkspaceSetup,
  onSignOut,
}: {
  activeModule: NavModule;
  onSelectModule: (m: NavModule) => void;
  onOpenMobileNav: () => void;
  onOpenNLEntry: () => void;
  onOpenWorkspaceSetup: () => void;
  onSignOut: () => void;
}) {
  const {
    currentWorkspace,
    currentUser,
    leads,
    contacts,
    companies,
    deals,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCRM();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ id: string; label: string; meta: string; target: NavModule }> = [];
    leads.forEach((l) => {
      if (l.name.toLowerCase().includes(q) || l.companyName.toLowerCase().includes(q)) {
        matches.push({ id: l.id, label: l.name, meta: `Lead · ${l.companyName}`, target: 'leads' });
      }
    });
    contacts.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)) {
        matches.push({ id: c.id, label: c.name, meta: `Contact · ${c.title}`, target: 'contacts' });
      }
    });
    companies.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)) {
        matches.push({ id: c.id, label: c.name, meta: `Company · ${c.industry}`, target: 'companies' });
      }
    });
    deals.forEach((d) => {
      if (d.title.toLowerCase().includes(q)) {
        matches.push({
          id: d.id,
          label: d.title,
          meta: `Deal · $${d.value.toLocaleString()}`,
          target: 'deals',
        });
      }
    });
    return matches.slice(0, 7);
  }, [query, leads, contacts, companies, deals]);

  return (
    <>
      <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-[#292929] bg-[#090909]/95 backdrop-blur-xs sticky top-0 z-30 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Mobile toggle + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden p-2 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/[0.06]"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="hidden sm:inline text-[#A1A1AA] truncate max-w-[160px]">{currentWorkspace.name}</span>
            <span className="hidden sm:inline text-[#292929]">/</span>
            <h1 className="font-display font-semibold text-white truncate">{MODULE_LABELS[activeModule]}</h1>
          </div>
        </div>

        {/* Zone 2: Global Search */}
        <div className="hidden md:block relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Search leads, contacts, companies, deals..."
            className="w-full bg-[#111111] border border-[#292929] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]/70 transition-colors"
          />
          {searchFocused && results.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#171717] border border-[#292929] rounded-lg shadow-2xl py-1 z-40">
              {results.map((r) => (
                <button
                  key={`${r.target}_${r.id}`}
                  type="button"
                  onMouseDown={() => {
                    onSelectModule(r.target);
                    setQuery('');
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-white/[0.05] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-xs font-medium text-white truncate">{r.label}</span>
                  <span className="text-[11px] text-[#A1A1AA] shrink-0">{r.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Zone 3: Quick Create + Notifications + Help + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Create Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setQuickMenuOpen((v) => !v);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#292929] bg-[#171717] text-white hover:border-[#D4AF37]/50 hover:text-[#F5D76E] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">Quick Create</span>
              <ChevronDown className="w-3 h-3 text-[#A1A1AA]" />
            </button>
            <AnimatePresence>
              {quickMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: LUXURY_EASE }}
                  className="absolute right-0 top-full mt-2 w-52 bg-[#171717] border border-[#292929] rounded-xl shadow-2xl py-1.5 z-40"
                >
                  {[
                    { label: 'New Lead', icon: Target, target: 'leads' as NavModule },
                    { label: 'New Contact', icon: UserCheck, target: 'contacts' as NavModule },
                    { label: 'New Deal', icon: Kanban, target: 'deals' as NavModule },
                    { label: 'New Company', icon: Building2, target: 'companies' as NavModule },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          onSelectModule(item.target);
                          setQuickMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.05] hover:text-[#F5D76E] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  <div className="border-t border-[#292929] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onOpenNLEntry();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-[#F5D76E] hover:bg-[#D4AF37]/10 flex items-center gap-2.5 cursor-pointer font-medium"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>AI Natural Language Entry</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button type="button" onClick={onOpenNLEntry} className={primaryBtnClass}>
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">AI Quick Entry</span>
          </button>

          {/* Notifications Center */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setQuickMenuOpen(false);
                setProfileOpen(false);
              }}
              className="relative p-2 rounded-lg border border-[#292929] bg-[#171717] text-[#A1A1AA] hover:text-white hover:border-[#D4AF37]/40 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-sm bg-[#D4AF37] text-[#090909] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: LUXURY_EASE }}
                  className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-[#171717] border border-[#292929] rounded-xl shadow-2xl overflow-hidden z-40"
                >
                  <div className="px-4 py-3 border-b border-[#292929] flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-white">Notifications</p>
                      <p className="text-[11px] text-[#A1A1AA]">{unreadCount} unread updates</p>
                    </div>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] hover:text-[#F5D76E] cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all as read</span>
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#292929]">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-xs text-[#A1A1AA] text-center">No notifications in this workspace.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-white/[0.03] transition-colors cursor-pointer ${
                            !n.read ? 'bg-[#D4AF37]/[0.05]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-white">{n.title}</span>
                            <span className="text-[10px] text-[#D4AF37]">{n.category}</span>
                          </div>
                          <p className="text-[11px] text-[#A1A1AA] mt-1 leading-relaxed">{n.description}</p>
                          <p className="text-[10px] text-zinc-500 mt-1">{formatDateTime(n.timestamp)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Help Button */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="hidden sm:flex p-2 rounded-lg border border-[#292929] bg-[#171717] text-[#A1A1AA] hover:text-white hover:border-[#D4AF37]/40 transition-colors cursor-pointer"
            aria-label="Workspace Help"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
                setQuickMenuOpen(false);
              }}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer"
              aria-label="Profile menu"
            >
              <Avatar src={currentUser?.avatar} name={currentUser?.name || 'User'} size="sm" />
              <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA] hidden sm:block" />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: LUXURY_EASE }}
                  className="absolute right-0 top-full mt-2 w-56 bg-[#171717] border border-[#292929] rounded-xl shadow-2xl py-1.5 z-40"
                >
                  <div className="px-3.5 py-2 border-b border-[#292929]">
                    <p className="text-xs font-semibold text-white truncate">{currentUser?.name}</p>
                    <p className="text-[11px] text-[#A1A1AA] truncate">{currentUser?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectModule('profile');
                      setProfileOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.05] flex items-center gap-2 cursor-pointer"
                  >
                    <UserCircle className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenWorkspaceSetup();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-zinc-200 hover:bg-white/[0.05] flex items-center gap-2 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Create / Join Workspace</span>
                  </button>
                  <div className="border-t border-[#292929] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-rose-300 hover:bg-white/[0.05] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit to Landing Page</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="NOVACRM Quick Guide"
        subtitle="Workspace shortcuts and AI capabilities"
      >
        <div className="space-y-4 text-xs text-[#A1A1AA] leading-relaxed">
          <div className="p-3.5 rounded-lg bg-[#1D1D1D] border border-[#292929]">
            <p className="font-semibold text-white">Workspace Invite Code</p>
            <p className="mt-1">
              Share <span className="font-mono-tabular text-[#F5D76E]">{currentWorkspace.inviteCode || 'AURELIA-2026'}</span>{' '}
              with colleagues so they can join <span className="text-white">{currentWorkspace.name}</span>.
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#1D1D1D] border border-[#292929]">
            <p className="font-semibold text-white">AI Quick Entry</p>
            <p className="mt-1">
              Use the top bar button to paste call notes or sentences—NOVACRM extracts structured leads, deal amounts,
              and follow-up tasks for your review.
            </p>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setHelpOpen(false)} className={secondaryBtnClass}>
              Close
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
