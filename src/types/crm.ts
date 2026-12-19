export type Role = 'Owner' | 'Admin' | 'Manager' | 'Sales Rep';

export type NavModule =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'activities'
  | 'tasks'
  | 'calendar'
  | 'follow-ups'
  | 'ai-assistant'
  | 'ai-scoring'
  | 'ai-email'
  | 'ai-meeting'
  | 'ai-content'
  | 'ai-insights'
  | 'ai-intelligence'
  | 'workflows'
  | 'workflow-templates'
  | 'workflow-history'
  | 'analytics'
  | 'documents'
  | 'proposals'
  | 'invoices'
  | 'products'
  | 'team'
  | 'integrations'
  | 'billing'
  | 'settings'
  | 'profile';

export type AppScreen = 'landing' | 'auth' | 'workspace-setup' | 'app';

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Unqualified' | 'Converted';
export type LeadPriority = 'High' | 'Medium' | 'Low';
export type LeadSource = 'Inbound Web' | 'LinkedIn' | 'Referral' | 'Partner' | 'Outbound' | 'Conference';

export interface Workspace {
  id: string;
  name: string;
  industry: string;
  businessType?: string;
  teamSize?: string;
  timeZone?: string;
  logoDataUrl?: string;
  inviteCode?: string;
  currency: string;
  plan: 'Starter' | 'Growth' | 'Enterprise';
  createdAt: string;
}

export interface CRMNotification {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  category: 'Lead' | 'Deal' | 'Task' | 'AI' | 'Billing';
  read: boolean;
  timestamp: string;
}

export interface SavedReport {
  id: string;
  workspaceId: string;
  name: string;
  metric: 'Revenue' | 'Leads' | 'Pipeline' | 'Team';
  cadence: 'Weekly' | 'Monthly' | 'On-Demand';
  lastGenerated: string;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  avatar: string;
  monthlyQuota: number;
  status: 'Active' | 'Invited';
}

export interface Company {
  id: string;
  workspaceId: string;
  name: string;
  industry: string;
  website: string;
  size: string;
  annualRevenue: number;
  location: string;
  accountOwnerId: string;
  notes: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  companyName: string;
  companyId?: string;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;
  score: number;
  scoreReasoning?: string;
  estimatedValue: number;
  ownerId: string;
  followUpDate: string;
  notes: string;
  createdAt: string;
}

export interface Contact {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  companyId: string;
  ownerId: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  lastContactedAt: string;
  notes: string;
  tags: string[];
  createdAt: string;
}

export interface PipelineStage {
  id: string;
  workspaceId: string;
  name: string;
  probability: number;
  order: number;
}

export interface Deal {
  id: string;
  workspaceId: string;
  title: string;
  companyId: string;
  contactId?: string;
  stageId: string;
  value: number;
  expectedCloseDate: string;
  ownerId: string;
  probability: number;
  status: 'Open' | 'Won' | 'Lost';
  notes: string;
  createdAt: string;
}

export type TaskType = 'Follow-up' | 'Call' | 'Meeting' | 'Proposal' | 'Admin';

export interface TaskItem {
  id: string;
  workspaceId: string;
  title: string;
  type: TaskType;
  dueDate: string;
  dueTime: string;
  priority: 'High' | 'Medium' | 'Low';
  completed: boolean;
  assigneeId: string;
  relatedType?: 'Lead' | 'Contact' | 'Deal' | 'Company';
  relatedId?: string;
  notes: string;
}

export interface Activity {
  id: string;
  workspaceId: string;
  entityType: 'Lead' | 'Contact' | 'Company' | 'Deal';
  entityId: string;
  kind: 'Note' | 'Call' | 'Email' | 'Meeting' | 'Stage Change' | 'AI Action';
  summary: string;
  authorId: string;
  timestamp: string;
}

export interface WorkflowRule {
  id: string;
  workspaceId: string;
  name: string;
  trigger: 'Lead Created' | 'Lead Qualified' | 'Deal Stage Changed' | 'Task Overdue' | 'Invoice Overdue';
  condition: string;
  action: string;
  active: boolean;
  executionsCount: number;
  lastRunAt?: string;
}

export interface WorkflowExecutionLog {
  id: string;
  workspaceId: string;
  workflowId: string;
  workflowName: string;
  entityLabel: string;
  outcome: 'Executed' | 'Skipped';
  details: string;
  timestamp: string;
}

export interface ProductService {
  id: string;
  workspaceId: string;
  name: string;
  sku: string;
  category: 'Retainer' | 'Consulting' | 'Software' | 'Implementation';
  unitPrice: number;
  billingCycle: 'One-Time' | 'Monthly' | 'Annual';
  active: boolean;
}

export interface Proposal {
  id: string;
  workspaceId: string;
  title: string;
  companyId: string;
  dealId?: string;
  amount: number;
  status: 'Draft' | 'Sent' | 'Viewed' | 'Accepted' | 'Declined';
  validUntil: string;
  createdAt: string;
  summary: string;
}

export interface Invoice {
  id: string;
  workspaceId: string;
  invoiceNumber: string;
  companyId: string;
  proposalId?: string;
  amount: number;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue';
  dueDate: string;
  paidAt?: string;
  createdAt: string;
}

export interface CRMDocument {
  id: string;
  workspaceId: string;
  title: string;
  category: 'Contract' | 'MSA' | 'Deck' | 'SOW' | 'Brief';
  companyId?: string;
  updatedAt: string;
  ownerId: string;
  sizeLabel: string;
}

export interface AuditLog {
  id: string;
  workspaceId: string;
  actorId: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface CustomField {
  id: string;
  workspaceId: string;
  entity: 'Lead' | 'Contact' | 'Deal' | 'Company';
  label: string;
  type: 'Text' | 'Number' | 'Date' | 'Select';
}

export interface WorkspaceSettings {
  workspaceId: string;
  aiTone: 'Executive' | 'Consultative' | 'Direct';
  requireAiConfirmation: boolean;
  autoLeadScoring: boolean;
  emailSyncConnected: boolean;
  calendarSyncConnected: boolean;
  slackAlertsEnabled: boolean;
  digestFrequency: 'Daily' | 'Weekly' | 'Off';
}

export interface CRMState {
  currentUserId: string;
  currentWorkspaceId: string;
  workspaces: Workspace[];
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
  settings: WorkspaceSettings[];
  notifications: CRMNotification[];
  savedReports: SavedReport[];
}
