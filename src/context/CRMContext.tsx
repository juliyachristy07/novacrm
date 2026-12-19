import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_CRM_STATE } from '../data/seedData';
import { crmApi } from '../services/crmApi';
import { supabase } from '../services/supabaseClient';
import {
  Activity,
  AuditLog,
  CRMDocument,
  CRMNotification,
  CRMState,
  Company,
  Contact,
  CustomField,
  Deal,
  Invoice,
  Lead,
  LeadStatus,
  PipelineStage,
  ProductService,
  Proposal,
  Role,
  SavedReport,
  TaskItem,
  TeamMember,
  WorkflowExecutionLog,
  WorkflowRule,
  Workspace,
  WorkspaceSettings,
} from '../types/crm';

const STORAGE_KEY = 'novacrm_workspace_state_v1';

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

interface CRMContextValue {
  state: CRMState;
  currentWorkspace: Workspace;
  currentUser: TeamMember;
  workspaceSettings: WorkspaceSettings;
  // Workspace-scoped slices
  team: TeamMember[];
  companies: Company[];
  leads: Lead[];
  contacts: Contact[];
  stages: PipelineStage[];
  deals: Deal[];
  tasks: TaskItem[];
  activities: Activity[];
  workflows: WorkflowRule[];
  workflowLogs: WorkflowExecutionLog[];
  products: ProductService[];
  proposals: Proposal[];
  invoices: Invoice[];
  documents: CRMDocument[];
  auditLogs: AuditLog[];
  customFields: CustomField[];
  notifications: CRMNotification[];
  savedReports: SavedReport[];
  // Session & Workspace Actions
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, industry: string) => void;
  completeWorkspaceSetup: (payload: {
    ownerName: string;
    ownerEmail: string;
    workspaceName: string;
    businessType: string;
    teamSize: string;
    currency: string;
    timeZone: string;
    logoDataUrl?: string;
    invites: Array<{ name: string; email: string; role: Role }>;
  }) => void;
  joinWorkspaceByCode: (inviteCode: string, userName: string, userEmail: string) => boolean;
  switchUser: (userId: string) => void;
  updateCurrentUserProfile: (patch: Partial<Pick<TeamMember, 'name' | 'title' | 'email'>>) => void;
  resetDemoData: () => void;
  // Lead Actions
  addLead: (input: Omit<Lead, 'id' | 'workspaceId' | 'createdAt'>) => Lead;
  importLeads: (rows: Array<Omit<Lead, 'id' | 'workspaceId' | 'createdAt'>>) => number;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  convertLead: (leadId: string, createDeal?: boolean) => void;
  // Contact Actions
  addContact: (input: Omit<Contact, 'id' | 'workspaceId' | 'createdAt'>) => Contact;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  // Company Actions
  addCompany: (input: Omit<Company, 'id' | 'workspaceId' | 'createdAt'>) => Company;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  deleteCompany: (id: string) => void;
  // Deal & Pipeline Actions
  addDeal: (input: Omit<Deal, 'id' | 'workspaceId' | 'createdAt'>) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  moveDealStage: (dealId: string, stageId: string) => void;
  deleteDeal: (id: string) => void;
  addStage: (name: string, probability: number) => void;
  deleteStage: (stageId: string) => void;
  // Task & Activity Actions
  addTask: (input: Omit<TaskItem, 'id' | 'workspaceId'>) => TaskItem;
  toggleTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  addActivity: (input: Omit<Activity, 'id' | 'workspaceId' | 'timestamp' | 'authorId'>) => void;
  // Workflow Actions
  toggleWorkflow: (id: string) => void;
  addWorkflow: (input: Omit<WorkflowRule, 'id' | 'workspaceId' | 'executionsCount'>) => void;
  runWorkflowManually: (id: string) => void;
  // Business Management Actions
  addProposal: (input: Omit<Proposal, 'id' | 'workspaceId' | 'createdAt'>) => void;
  updateProposalStatus: (id: string, status: Proposal['status']) => void;
  convertProposalToInvoice: (proposalId: string) => void;
  addInvoice: (input: Omit<Invoice, 'id' | 'workspaceId' | 'createdAt'>) => void;
  markInvoicePaid: (id: string) => void;
  addProduct: (input: Omit<ProductService, 'id' | 'workspaceId'>) => void;
  addDocument: (input: Omit<CRMDocument, 'id' | 'workspaceId' | 'updatedAt' | 'ownerId'>) => void;
  // Team & Settings Actions
  inviteMember: (name: string, email: string, role: Role, title: string) => void;
  updateMemberRole: (id: string, role: Role) => void;
  updateWorkspaceSettings: (patch: Partial<WorkspaceSettings>) => void;
  addCustomField: (entity: CustomField['entity'], label: string, type: CustomField['type']) => void;
  deleteCustomField: (id: string) => void;
  // Notifications & Reports
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addSavedReport: (name: string, metric: SavedReport['metric'], cadence: SavedReport['cadence']) => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CRMState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CRMState>;
        return {
          ...SEED_CRM_STATE,
          ...parsed,
          notifications: parsed.notifications ?? SEED_CRM_STATE.notifications,
          savedReports: parsed.savedReports ?? SEED_CRM_STATE.savedReports,
        };
      }
    } catch {
      // Fallback to seed data
    }
    return SEED_CRM_STATE;
  });

  const hasHydratedRemoteRef = useRef(false);

  // Initial server workspace check: hydrate if no local override exists, or seed remote store
  useEffect(() => {
    let active = true;
    const hasLocalState = Boolean(localStorage.getItem(STORAGE_KEY));
    crmApi.workspace
      .load()
      .then(({ state: remoteState }) => {
        if (!active) return;
        if (remoteState && !hasLocalState) {
          setState((prev) => ({
            ...prev,
            ...remoteState,
            notifications: remoteState.notifications ?? prev.notifications,
            savedReports: remoteState.savedReports ?? prev.savedReports,
          }));
        } else if (!remoteState) {
          void crmApi.workspace.sync(state).catch(() => {});
        }
        hasHydratedRemoteRef.current = true;
      })
      .catch(() => {
        hasHydratedRemoteRef.current = true;
      });
    return () => {
      active = false;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-hydrate from Supabase Postgres whenever a user signs in (or seed on first login)
  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        void crmApi.workspace
          .load()
          .then(({ state: remoteState }) => {
            if (remoteState) {
              setState((prev) => ({
                ...prev,
                ...remoteState,
                notifications: remoteState.notifications ?? prev.notifications,
                savedReports: remoteState.savedReports ?? prev.savedReports,
              }));
            } else {
              void crmApi.workspace.sync(state).catch(() => {});
            }
          })
          .catch(() => {});
      }
    });
    return () => {
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }

    const syncTimer = setTimeout(() => {
      if (!hasHydratedRemoteRef.current) return;
      void crmApi.workspace.sync(state).catch(() => {
        // Non-blocking fallback: localStorage remains authoritative offline
      });
    }, 600);

    return () => clearTimeout(syncTimer);
  }, [state]);

  const wsId = state.currentWorkspaceId;

  const currentWorkspace = useMemo(
    () => state.workspaces.find((w) => w.id === wsId) ?? state.workspaces[0],
    [state.workspaces, wsId]
  );

  const team = useMemo(() => state.team.filter((m) => m.workspaceId === wsId), [state.team, wsId]);
  const currentUser = useMemo(
    () => team.find((m) => m.id === state.currentUserId) ?? team[0] ?? state.team[0],
    [team, state.currentUserId, state.team]
  );

  const workspaceSettings = useMemo(
    () =>
      state.settings.find((s) => s.workspaceId === wsId) ?? {
        workspaceId: wsId,
        aiTone: 'Executive' as const,
        requireAiConfirmation: true,
        autoLeadScoring: true,
        emailSyncConnected: true,
        calendarSyncConnected: true,
        slackAlertsEnabled: false,
        digestFrequency: 'Daily' as const,
      },
    [state.settings, wsId]
  );

  const companies = useMemo(() => state.companies.filter((c) => c.workspaceId === wsId), [state.companies, wsId]);
  const leads = useMemo(() => state.leads.filter((l) => l.workspaceId === wsId), [state.leads, wsId]);
  const contacts = useMemo(() => state.contacts.filter((c) => c.workspaceId === wsId), [state.contacts, wsId]);
  const stages = useMemo(
    () => state.stages.filter((s) => s.workspaceId === wsId).sort((a, b) => a.order - b.order),
    [state.stages, wsId]
  );
  const deals = useMemo(() => state.deals.filter((d) => d.workspaceId === wsId), [state.deals, wsId]);
  const tasks = useMemo(() => state.tasks.filter((t) => t.workspaceId === wsId), [state.tasks, wsId]);
  const activities = useMemo(
    () => state.activities.filter((a) => a.workspaceId === wsId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [state.activities, wsId]
  );
  const workflows = useMemo(() => state.workflows.filter((w) => w.workspaceId === wsId), [state.workflows, wsId]);
  const workflowLogs = useMemo(
    () => state.workflowLogs.filter((l) => l.workspaceId === wsId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [state.workflowLogs, wsId]
  );
  const products = useMemo(() => state.products.filter((p) => p.workspaceId === wsId), [state.products, wsId]);
  const proposals = useMemo(() => state.proposals.filter((p) => p.workspaceId === wsId), [state.proposals, wsId]);
  const invoices = useMemo(() => state.invoices.filter((i) => i.workspaceId === wsId), [state.invoices, wsId]);
  const documents = useMemo(() => state.documents.filter((d) => d.workspaceId === wsId), [state.documents, wsId]);
  const auditLogs = useMemo(
    () => state.auditLogs.filter((a) => a.workspaceId === wsId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [state.auditLogs, wsId]
  );
  const customFields = useMemo(() => state.customFields.filter((f) => f.workspaceId === wsId), [state.customFields, wsId]);
  const notifications = useMemo(
    () => (state.notifications ?? []).filter((n) => n.workspaceId === wsId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [state.notifications, wsId]
  );
  const savedReports = useMemo(
    () => (state.savedReports ?? []).filter((r) => r.workspaceId === wsId),
    [state.savedReports, wsId]
  );

  const appendAudit = (prev: CRMState, action: string, target: string): AuditLog[] => [
    {
      id: uid('aud'),
      workspaceId: prev.currentWorkspaceId,
      actorId: prev.currentUserId,
      action,
      target,
      timestamp: new Date().toISOString(),
    },
    ...prev.auditLogs,
  ];

  const switchWorkspace = (workspaceId: string) => {
    setState((prev) => {
      const wsTeam = prev.team.filter((m) => m.workspaceId === workspaceId);
      return {
        ...prev,
        currentWorkspaceId: workspaceId,
        currentUserId: wsTeam[0]?.id ?? prev.currentUserId,
      };
    });
  };

  const createWorkspace = (name: string, industry: string) => {
    const newWsId = uid('ws');
    const newMemberId = uid('usr');
    setState((prev) => {
      const actor = prev.team.find((m) => m.id === prev.currentUserId) ?? prev.team[0];
      return {
        ...prev,
        currentWorkspaceId: newWsId,
        currentUserId: newMemberId,
        workspaces: [
          ...prev.workspaces,
          {
            id: newWsId,
            name,
            industry,
            inviteCode: `${name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'NV')}-2026`,
            currency: 'USD',
            plan: 'Starter',
            createdAt: new Date().toISOString(),
          },
        ],
        team: [
          ...prev.team,
          {
            ...actor,
            id: newMemberId,
            workspaceId: newWsId,
            role: 'Owner',
          },
        ],
        stages: [
          ...prev.stages,
          { id: uid('stg'), workspaceId: newWsId, name: 'Discovery', probability: 25, order: 1 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Proposal', probability: 60, order: 2 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Negotiation', probability: 85, order: 3 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Closed Won', probability: 100, order: 4 },
        ],
        settings: [
          ...prev.settings,
          {
            workspaceId: newWsId,
            aiTone: 'Executive',
            requireAiConfirmation: true,
            autoLeadScoring: true,
            emailSyncConnected: false,
            calendarSyncConnected: false,
            slackAlertsEnabled: false,
            digestFrequency: 'Daily',
          },
        ],
      };
    });
  };

  const completeWorkspaceSetup: CRMContextValue['completeWorkspaceSetup'] = (payload) => {
    const newWsId = uid('ws');
    const ownerId = uid('usr');
    setState((prev) => {
      const invitedMembers: TeamMember[] = payload.invites
        .filter((inv) => inv.email.trim())
        .map((inv) => ({
          id: uid('usr'),
          workspaceId: newWsId,
          name: inv.name.trim() || inv.email.split('@')[0],
          email: inv.email.trim(),
          role: inv.role,
          title: inv.role === 'Admin' ? 'Revenue Operations' : 'Account Executive',
          avatar: '',
          monthlyQuota: 65000,
          status: 'Invited',
        }));

      return {
        ...prev,
        currentWorkspaceId: newWsId,
        currentUserId: ownerId,
        workspaces: [
          ...prev.workspaces,
          {
            id: newWsId,
            name: payload.workspaceName,
            industry: payload.businessType,
            businessType: payload.businessType,
            teamSize: payload.teamSize,
            timeZone: payload.timeZone,
            logoDataUrl: payload.logoDataUrl,
            inviteCode: `${payload.workspaceName.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'NV')}-2026`,
            currency: payload.currency,
            plan: 'Growth',
            createdAt: new Date().toISOString(),
          },
        ],
        team: [
          ...prev.team,
          {
            id: ownerId,
            workspaceId: newWsId,
            name: payload.ownerName || 'Workspace Owner',
            email: payload.ownerEmail || 'owner@novacrm.io',
            role: 'Owner',
            title: 'Founder & Owner',
            avatar: '',
            monthlyQuota: 100000,
            status: 'Active',
          },
          ...invitedMembers,
        ],
        stages: [
          ...prev.stages,
          { id: uid('stg'), workspaceId: newWsId, name: 'Discovery', probability: 20, order: 1 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Qualified', probability: 45, order: 2 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Proposal Sent', probability: 70, order: 3 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Negotiation', probability: 85, order: 4 },
          { id: uid('stg'), workspaceId: newWsId, name: 'Closed Won', probability: 100, order: 5 },
        ],
        workflows: [
          ...prev.workflows,
          {
            id: uid('wf'),
            workspaceId: newWsId,
            name: 'Auto-Assign High-Value Inbound Leads',
            trigger: 'Lead Created',
            condition: 'Estimated Value >= $40,000',
            action: 'Assign to Workspace Owner & schedule 24h follow-up',
            active: true,
            executionsCount: 0,
          },
        ],
        notifications: [
          {
            id: uid('ntf'),
            workspaceId: newWsId,
            title: 'Workspace Provisioned',
            description: `${payload.workspaceName} is ready. Add your first leads or import a CSV batch.`,
            category: 'AI',
            read: false,
            timestamp: new Date().toISOString(),
          },
          ...(prev.notifications ?? []),
        ],
        settings: [
          ...prev.settings,
          {
            workspaceId: newWsId,
            aiTone: 'Executive',
            requireAiConfirmation: true,
            autoLeadScoring: true,
            emailSyncConnected: false,
            calendarSyncConnected: false,
            slackAlertsEnabled: false,
            digestFrequency: 'Daily',
          },
        ],
      };
    });
  };

  const joinWorkspaceByCode = (inviteCode: string, userName: string, userEmail: string): boolean => {
    const code = inviteCode.trim().toUpperCase();
    const target = state.workspaces.find(
      (w) => (w.inviteCode || '').toUpperCase() === code || w.id.toUpperCase() === code
    );
    if (!target) return false;
    const newId = uid('usr');
    setState((prev) => ({
      ...prev,
      currentWorkspaceId: target.id,
      currentUserId: newId,
      team: [
        ...prev.team,
        {
          id: newId,
          workspaceId: target.id,
          name: userName || 'Team Member',
          email: userEmail || 'member@novacrm.io',
          role: 'Sales Rep',
          title: 'Account Executive',
          avatar: '',
          monthlyQuota: 70000,
          status: 'Active',
        },
      ],
    }));
    return true;
  };

  const switchUser = (userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const updateCurrentUserProfile = (patch: Partial<Pick<TeamMember, 'name' | 'title' | 'email'>>) => {
    setState((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === prev.currentUserId ? { ...m, ...patch } : m)),
      auditLogs: appendAudit(prev, 'Updated Profile', patch.name || 'User account'),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(SEED_CRM_STATE);
  };

  const addLead = (input: Omit<Lead, 'id' | 'workspaceId' | 'createdAt'>): Lead => {
    const lead: Lead = {
      ...input,
      id: uid('lead'),
      workspaceId: wsId,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => {
      let nextTasks = prev.tasks;
      let nextLogs = prev.workflowLogs;
      let nextWorkflows = prev.workflows;
      const autoAssignRule = prev.workflows.find(
        (w) => w.workspaceId === prev.currentWorkspaceId && w.trigger === 'Lead Created' && w.active
      );
      if (autoAssignRule && lead.estimatedValue >= 40000) {
        const vp = prev.team.find((m) => m.workspaceId === prev.currentWorkspaceId && m.role === 'Admin') ?? prev.team[0];
        if (vp) {
          lead.ownerId = vp.id;
        }
        nextTasks = [
          {
            id: uid('tsk'),
            workspaceId: prev.currentWorkspaceId,
            title: `24h Executive Follow-up: ${lead.name} (${lead.companyName})`,
            type: 'Follow-up',
            dueDate: todayISO(1),
            dueTime: '10:00',
            priority: 'High',
            completed: false,
            assigneeId: lead.ownerId,
            relatedType: 'Lead',
            relatedId: lead.id,
            notes: 'Created automatically by workflow rule.',
          },
          ...nextTasks,
        ];
        nextLogs = [
          {
            id: uid('wfl'),
            workspaceId: prev.currentWorkspaceId,
            workflowId: autoAssignRule.id,
            workflowName: autoAssignRule.name,
            entityLabel: `${lead.name} (${lead.companyName})`,
            outcome: 'Executed',
            details: `Auto-assigned high-value lead ($${lead.estimatedValue.toLocaleString()}) and scheduled follow-up.`,
            timestamp: new Date().toISOString(),
          },
          ...nextLogs,
        ];
        nextWorkflows = prev.workflows.map((w) =>
          w.id === autoAssignRule.id ? { ...w, executionsCount: w.executionsCount + 1, lastRunAt: new Date().toISOString() } : w
        );
      }
      return {
        ...prev,
        leads: [lead, ...prev.leads],
        tasks: nextTasks,
        workflowLogs: nextLogs,
        workflows: nextWorkflows,
        auditLogs: appendAudit(prev, 'Created Lead', `${lead.name} · ${lead.companyName}`),
      };
    });
    return lead;
  };

  const updateLead = (id: string, patch: Partial<Lead>) => {
    setState((prev) => {
      const existing = prev.leads.find((l) => l.id === id);
      let nextTasks = prev.tasks;
      let nextLogs = prev.workflowLogs;
      let nextWorkflows = prev.workflows;

      if (existing && patch.status === 'Qualified' && existing.status !== 'Qualified') {
        const qualRule = prev.workflows.find(
          (w) => w.workspaceId === prev.currentWorkspaceId && w.trigger === 'Lead Qualified' && w.active
        );
        if (qualRule) {
          nextTasks = [
            {
              id: uid('tsk'),
              workspaceId: prev.currentWorkspaceId,
              title: `Discovery Call with ${existing.name} (${existing.companyName})`,
              type: 'Call',
              dueDate: todayISO(2),
              dueTime: '11:00',
              priority: 'High',
              completed: false,
              assigneeId: existing.ownerId,
              relatedType: 'Lead',
              relatedId: existing.id,
              notes: 'Triggered automatically upon lead qualification.',
            },
            ...nextTasks,
          ];
          nextLogs = [
            {
              id: uid('wfl'),
              workspaceId: prev.currentWorkspaceId,
              workflowId: qualRule.id,
              workflowName: qualRule.name,
              entityLabel: `${existing.name} (${existing.companyName})`,
              outcome: 'Executed',
              details: 'Created Discovery Call task due in 2 business days.',
              timestamp: new Date().toISOString(),
            },
            ...nextLogs,
          ];
          nextWorkflows = prev.workflows.map((w) =>
            w.id === qualRule.id ? { ...w, executionsCount: w.executionsCount + 1, lastRunAt: new Date().toISOString() } : w
          );
        }
      }

      return {
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        tasks: nextTasks,
        workflowLogs: nextLogs,
        workflows: nextWorkflows,
      };
    });
  };

  const deleteLead = (id: string) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === id);
      return {
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
        auditLogs: target ? appendAudit(prev, 'Deleted Lead', target.name) : prev.auditLogs,
      };
    });
  };

  const convertLead = (leadId: string, createDeal = true) => {
    setState((prev) => {
      const lead = prev.leads.find((l) => l.id === leadId);
      if (!lead) return prev;

      let companyId = lead.companyId;
      let nextCompanies = prev.companies;
      if (!companyId) {
        const existingCompany = prev.companies.find(
          (c) => c.workspaceId === prev.currentWorkspaceId && c.name.toLowerCase() === lead.companyName.toLowerCase()
        );
        if (existingCompany) {
          companyId = existingCompany.id;
        } else {
          const newCompany: Company = {
            id: uid('cmp'),
            workspaceId: prev.currentWorkspaceId,
            name: lead.companyName || `${lead.name} Co.`,
            industry: 'Technology & Services',
            website: '',
            size: '10-50 employees',
            annualRevenue: Math.max(lead.estimatedValue * 10, 1000000),
            location: 'United States',
            accountOwnerId: lead.ownerId,
            notes: `Created from lead conversion of ${lead.name}.`,
            createdAt: new Date().toISOString(),
          };
          companyId = newCompany.id;
          nextCompanies = [newCompany, ...prev.companies];
        }
      }

      const newContact: Contact = {
        id: uid('cnt'),
        workspaceId: prev.currentWorkspaceId,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        title: lead.title,
        companyId,
        ownerId: lead.ownerId,
        sentiment: 'Positive',
        lastContactedAt: new Date().toISOString(),
        notes: lead.notes,
        tags: ['Converted Lead'],
        createdAt: new Date().toISOString(),
      };

      const firstStage =
        prev.stages
          .filter((s) => s.workspaceId === prev.currentWorkspaceId)
          .sort((a, b) => a.order - b.order)[1] ??
        prev.stages.find((s) => s.workspaceId === prev.currentWorkspaceId);

      const nextDeals =
        createDeal && firstStage
          ? [
              {
                id: uid('deal'),
                workspaceId: prev.currentWorkspaceId,
                title: `${lead.companyName} · Strategic Engagement`,
                companyId,
                contactId: newContact.id,
                stageId: firstStage.id,
                value: lead.estimatedValue || 25000,
                expectedCloseDate: todayISO(30),
                ownerId: lead.ownerId,
                probability: firstStage.probability,
                status: 'Open' as const,
                notes: lead.notes,
                createdAt: new Date().toISOString(),
              },
              ...prev.deals,
            ]
          : prev.deals;

      return {
        ...prev,
        companies: nextCompanies,
        contacts: [newContact, ...prev.contacts],
        deals: nextDeals,
        leads: prev.leads.map((l) => (l.id === leadId ? { ...l, status: 'Converted' as LeadStatus, companyId } : l)),
        activities: [
          {
            id: uid('act'),
            workspaceId: prev.currentWorkspaceId,
            entityType: 'Contact',
            entityId: newContact.id,
            kind: 'Note',
            summary: `Converted lead ${lead.name} to contact${createDeal ? ' and created pipeline opportunity' : ''}.`,
            authorId: prev.currentUserId,
            timestamp: new Date().toISOString(),
          },
          ...prev.activities,
        ],
        auditLogs: appendAudit(prev, 'Converted Lead', `${lead.name} -> Contact & Opportunity`),
      };
    });
  };

  const addContact = (input: Omit<Contact, 'id' | 'workspaceId' | 'createdAt'>): Contact => {
    const contact: Contact = { ...input, id: uid('cnt'), workspaceId: wsId, createdAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      contacts: [contact, ...prev.contacts],
      auditLogs: appendAudit(prev, 'Created Contact', contact.name),
    }));
    return contact;
  };

  const updateContact = (id: string, patch: Partial<Contact>) => {
    setState((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const deleteContact = (id: string) => {
    setState((prev) => ({ ...prev, contacts: prev.contacts.filter((c) => c.id !== id) }));
  };

  const addCompany = (input: Omit<Company, 'id' | 'workspaceId' | 'createdAt'>): Company => {
    const company: Company = { ...input, id: uid('cmp'), workspaceId: wsId, createdAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      companies: [company, ...prev.companies],
      auditLogs: appendAudit(prev, 'Created Company', company.name),
    }));
    return company;
  };

  const updateCompany = (id: string, patch: Partial<Company>) => {
    setState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const deleteCompany = (id: string) => {
    setState((prev) => ({ ...prev, companies: prev.companies.filter((c) => c.id !== id) }));
  };

  const addDeal = (input: Omit<Deal, 'id' | 'workspaceId' | 'createdAt'>): Deal => {
    const deal: Deal = { ...input, id: uid('deal'), workspaceId: wsId, createdAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      deals: [deal, ...prev.deals],
      auditLogs: appendAudit(prev, 'Created Deal', `${deal.title} ($${deal.value.toLocaleString()})`),
    }));
    return deal;
  };

  const updateDeal = (id: string, patch: Partial<Deal>) => {
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const moveDealStage = (dealId: string, stageId: string) => {
    setState((prev) => {
      const stage = prev.stages.find((s) => s.id === stageId);
      const deal = prev.deals.find((d) => d.id === dealId);
      if (!stage || !deal || deal.stageId === stageId) return prev;

      const isWon = stage.probability === 100 || stage.name.toLowerCase().includes('won');
      let nextLogs = prev.workflowLogs;
      let nextWorkflows = prev.workflows;
      const stageRule = prev.workflows.find(
        (w) => w.workspaceId === prev.currentWorkspaceId && w.trigger === 'Deal Stage Changed' && w.active
      );
      if (stageRule && stage.name.toLowerCase().includes('negotiation') && deal.value >= 50000) {
        nextLogs = [
          {
            id: uid('wfl'),
            workspaceId: prev.currentWorkspaceId,
            workflowId: stageRule.id,
            workflowName: stageRule.name,
            entityLabel: deal.title,
            outcome: 'Executed',
            details: `Notified Managing Partner on $${deal.value.toLocaleString()} deal entering ${stage.name}.`,
            timestamp: new Date().toISOString(),
          },
          ...nextLogs,
        ];
        nextWorkflows = prev.workflows.map((w) =>
          w.id === stageRule.id ? { ...w, executionsCount: w.executionsCount + 1, lastRunAt: new Date().toISOString() } : w
        );
      }

      return {
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === dealId
            ? { ...d, stageId, probability: stage.probability, status: isWon ? 'Won' : 'Open' }
            : d
        ),
        activities: [
          {
            id: uid('act'),
            workspaceId: prev.currentWorkspaceId,
            entityType: 'Deal',
            entityId: dealId,
            kind: 'Stage Change',
            summary: `Moved "${deal.title}" to ${stage.name} (${stage.probability}% probability).`,
            authorId: prev.currentUserId,
            timestamp: new Date().toISOString(),
          },
          ...prev.activities,
        ],
        workflowLogs: nextLogs,
        workflows: nextWorkflows,
        auditLogs: appendAudit(prev, 'Updated Deal Stage', `${deal.title} -> ${stage.name}`),
      };
    });
  };

  const deleteDeal = (id: string) => {
    setState((prev) => ({ ...prev, deals: prev.deals.filter((d) => d.id !== id) }));
  };

  const addStage = (name: string, probability: number) => {
    setState((prev) => {
      const wsStages = prev.stages.filter((s) => s.workspaceId === prev.currentWorkspaceId);
      const maxOrder = wsStages.reduce((m, s) => Math.max(m, s.order), 0);
      return {
        ...prev,
        stages: [
          ...prev.stages,
          { id: uid('stg'), workspaceId: prev.currentWorkspaceId, name, probability, order: maxOrder + 1 },
        ],
      };
    });
  };

  const deleteStage = (stageId: string) => {
    setState((prev) => ({
      ...prev,
      stages: prev.stages.filter((s) => s.id !== stageId),
    }));
  };

  const addTask = (input: Omit<TaskItem, 'id' | 'workspaceId'>): TaskItem => {
    const task: TaskItem = { ...input, id: uid('tsk'), workspaceId: wsId };
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    return task;
  };

  const toggleTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const deleteTask = (taskId: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
  };

  const addActivity = (input: Omit<Activity, 'id' | 'workspaceId' | 'timestamp' | 'authorId'>) => {
    setState((prev) => ({
      ...prev,
      activities: [
        {
          ...input,
          id: uid('act'),
          workspaceId: prev.currentWorkspaceId,
          authorId: prev.currentUserId,
          timestamp: new Date().toISOString(),
        },
        ...prev.activities,
      ],
    }));
  };

  const toggleWorkflow = (id: string) => {
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.map((w) => (w.id === id ? { ...w, active: !w.active } : w)),
    }));
  };

  const addWorkflow = (input: Omit<WorkflowRule, 'id' | 'workspaceId' | 'executionsCount'>) => {
    setState((prev) => ({
      ...prev,
      workflows: [...prev.workflows, { ...input, id: uid('wf'), workspaceId: wsId, executionsCount: 0 }],
      auditLogs: appendAudit(prev, 'Created Automation Rule', input.name),
    }));
  };

  const runWorkflowManually = (id: string) => {
    setState((prev) => {
      const rule = prev.workflows.find((w) => w.id === id);
      if (!rule) return prev;
      return {
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === id ? { ...w, executionsCount: w.executionsCount + 1, lastRunAt: new Date().toISOString() } : w
        ),
        workflowLogs: [
          {
            id: uid('wfl'),
            workspaceId: prev.currentWorkspaceId,
            workflowId: rule.id,
            workflowName: rule.name,
            entityLabel: 'Manual Workspace Sweep',
            outcome: 'Executed',
            details: `Manually verified condition (${rule.condition}) and executed: ${rule.action}.`,
            timestamp: new Date().toISOString(),
          },
          ...prev.workflowLogs,
        ],
      };
    });
  };

  const addProposal = (input: Omit<Proposal, 'id' | 'workspaceId' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      proposals: [{ ...input, id: uid('prp'), workspaceId: wsId, createdAt: new Date().toISOString() }, ...prev.proposals],
      auditLogs: appendAudit(prev, 'Created Proposal', input.title),
    }));
  };

  const updateProposalStatus = (id: string, status: Proposal['status']) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  };

  const convertProposalToInvoice = (proposalId: string) => {
    setState((prev) => {
      const prp = prev.proposals.find((p) => p.id === proposalId);
      if (!prp) return prev;
      const num = `INV-2026-${1045 + prev.invoices.length}`;
      return {
        ...prev,
        proposals: prev.proposals.map((p) => (p.id === proposalId ? { ...p, status: 'Accepted' } : p)),
        invoices: [
          {
            id: uid('inv'),
            workspaceId: prev.currentWorkspaceId,
            invoiceNumber: num,
            companyId: prp.companyId,
            proposalId: prp.id,
            amount: prp.amount,
            status: 'Sent',
            dueDate: todayISO(14),
            createdAt: new Date().toISOString(),
          },
          ...prev.invoices,
        ],
        auditLogs: appendAudit(prev, 'Generated Invoice from Proposal', `${num} ($${prp.amount.toLocaleString()})`),
      };
    });
  };

  const addInvoice = (input: Omit<Invoice, 'id' | 'workspaceId' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      invoices: [{ ...input, id: uid('inv'), workspaceId: wsId, createdAt: new Date().toISOString() }, ...prev.invoices],
      auditLogs: appendAudit(prev, 'Created Invoice', input.invoiceNumber),
    }));
  };

  const markInvoicePaid = (id: string) => {
    setState((prev) => {
      const inv = prev.invoices.find((i) => i.id === id);
      return {
        ...prev,
        invoices: prev.invoices.map((i) =>
          i.id === id ? { ...i, status: 'Paid', paidAt: todayISO(0) } : i
        ),
        auditLogs: inv ? appendAudit(prev, 'Marked Invoice Paid', inv.invoiceNumber) : prev.auditLogs,
      };
    });
  };

  const addProduct = (input: Omit<ProductService, 'id' | 'workspaceId'>) => {
    setState((prev) => ({
      ...prev,
      products: [{ ...input, id: uid('prd'), workspaceId: wsId }, ...prev.products],
    }));
  };

  const addDocument = (input: Omit<CRMDocument, 'id' | 'workspaceId' | 'updatedAt' | 'ownerId'>) => {
    setState((prev) => ({
      ...prev,
      documents: [
        { ...input, id: uid('doc'), workspaceId: wsId, updatedAt: todayISO(0), ownerId: prev.currentUserId },
        ...prev.documents,
      ],
    }));
  };

  const inviteMember = (name: string, email: string, role: Role, title: string) => {
    setState((prev) => ({
      ...prev,
      team: [
        ...prev.team,
        {
          id: uid('usr'),
          workspaceId: prev.currentWorkspaceId,
          name,
          email,
          role,
          title,
          avatar: '',
          monthlyQuota: 60000,
          status: 'Invited',
        },
      ],
      auditLogs: appendAudit(prev, 'Invited Team Member', `${name} (${role})`),
    }));
  };

  const updateMemberRole = (id: string, role: Role) => {
    setState((prev) => ({
      ...prev,
      team: prev.team.map((m) => (m.id === id ? { ...m, role } : m)),
      auditLogs: appendAudit(prev, 'Updated Member Role', `Member ${id} -> ${role}`),
    }));
  };

  const updateWorkspaceSettings = (patch: Partial<WorkspaceSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: prev.settings.map((s) => (s.workspaceId === prev.currentWorkspaceId ? { ...s, ...patch } : s)),
    }));
  };

  const addCustomField = (entity: CustomField['entity'], label: string, type: CustomField['type']) => {
    setState((prev) => ({
      ...prev,
      customFields: [...prev.customFields, { id: uid('cf'), workspaceId: wsId, entity, label, type }],
    }));
  };

  const deleteCustomField = (id: string) => {
    setState((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((f) => f.id !== id),
    }));
  };

  const importLeads = (rows: Array<Omit<Lead, 'id' | 'workspaceId' | 'createdAt'>>): number => {
    const created: Lead[] = rows.map((row) => ({
      ...row,
      id: uid('lead'),
      workspaceId: wsId,
      createdAt: new Date().toISOString(),
    }));
    if (created.length === 0) return 0;
    setState((prev) => ({
      ...prev,
      leads: [...created, ...prev.leads],
      notifications: [
        {
          id: uid('ntf'),
          workspaceId: prev.currentWorkspaceId,
          title: 'Lead Import Completed',
          description: `Imported ${created.length} leads into your workspace.`,
          category: 'Lead',
          read: false,
          timestamp: new Date().toISOString(),
        },
        ...(prev.notifications ?? []),
      ],
      auditLogs: appendAudit(prev, 'Imported Leads Batch', `${created.length} records`),
    }));
    return created.length;
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: (prev.notifications ?? []).map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: (prev.notifications ?? []).map((n) =>
        n.workspaceId === prev.currentWorkspaceId ? { ...n, read: true } : n
      ),
    }));
  };

  const addSavedReport = (
    name: string,
    metric: SavedReport['metric'],
    cadence: SavedReport['cadence']
  ) => {
    setState((prev) => ({
      ...prev,
      savedReports: [
        {
          id: uid('rep'),
          workspaceId: prev.currentWorkspaceId,
          name,
          metric,
          cadence,
          lastGenerated: todayISO(0),
        },
        ...(prev.savedReports ?? []),
      ],
    }));
  };

  return (
    <CRMContext.Provider
      value={{
        state,
        currentWorkspace,
        currentUser,
        workspaceSettings,
        team,
        companies,
        leads,
        contacts,
        stages,
        deals,
        tasks,
        activities,
        workflows,
        workflowLogs,
        products,
        proposals,
        invoices,
        documents,
        auditLogs,
        customFields,
        notifications,
        savedReports,
        switchWorkspace,
        createWorkspace,
        completeWorkspaceSetup,
        joinWorkspaceByCode,
        switchUser,
        updateCurrentUserProfile,
        resetDemoData,
        addLead,
        importLeads,
        updateLead,
        deleteLead,
        convertLead,
        addContact,
        updateContact,
        deleteContact,
        addCompany,
        updateCompany,
        deleteCompany,
        addDeal,
        updateDeal,
        moveDealStage,
        deleteDeal,
        addStage,
        deleteStage,
        addTask,
        toggleTask,
        deleteTask,
        addActivity,
        toggleWorkflow,
        addWorkflow,
        runWorkflowManually,
        addProposal,
        updateProposalStatus,
        convertProposalToInvoice,
        addInvoice,
        markInvoicePaid,
        addProduct,
        addDocument,
        inviteMember,
        updateMemberRole,
        updateWorkspaceSettings,
        addCustomField,
        deleteCustomField,
        markNotificationRead,
        markAllNotificationsRead,
        addSavedReport,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
