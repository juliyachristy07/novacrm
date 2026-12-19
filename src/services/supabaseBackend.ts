import type { CRMState } from '../types/crm';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export type SupabaseTableResource =
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'tasks'
  | 'proposals'
  | 'invoices'
  | 'workflows';

export async function getAuthenticatedSupabaseUser() {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

export async function signOutFromSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out errors when offline
  }
}

/**
 * Loads the logged-in user's full CRM workspace directly from Supabase Postgres
 * (public.crm_workspace_snapshots). Requires zero Node/Express backend.
 */
export async function loadWorkspaceFromSupabase(): Promise<{
  state: CRMState | null;
  source: 'supabase';
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { state: null, source: 'supabase' };
  }
  const user = await getAuthenticatedSupabaseUser();
  if (!user) {
    return { state: null, source: 'supabase' };
  }

  const { data, error } = await supabase
    .from('crm_workspace_snapshots')
    .select('state')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Unable to load workspace from Supabase.');
  }

  return {
    state: (data?.state as CRMState | null) ?? null,
    source: 'supabase',
  };
}

/**
 * Saves the logged-in user's full CRM workspace directly to Supabase Postgres
 * AND mirrors records into the relational tables so Supabase Table Editor shows live rows.
 */
export async function syncWorkspaceToSupabase(state: CRMState): Promise<{
  ok: boolean;
  syncedAt: string;
  source: 'supabase';
}> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  const user = await getAuthenticatedSupabaseUser();
  if (!user) {
    throw new Error('No authenticated Supabase user session.');
  }

  const syncedAt = new Date().toISOString();

  // 1. Primary atomic cloud snapshot (guaranteed consistent full state)
  const { error: snapError } = await supabase
    .from('crm_workspace_snapshots')
    .upsert(
      {
        user_id: user.id,
        state,
        updated_at: syncedAt,
      },
      { onConflict: 'user_id' }
    );

  if (snapError) {
    throw new Error(snapError.message || 'Unable to save workspace snapshot to Supabase.');
  }

  // 2. Best-effort mirror to normalized SQL tables for Table Editor, SQL queries & reports
  void mirrorRelationalTables(user.id, state).catch(() => {
    // Non-fatal: crm_workspace_snapshots is already safely persisted
  });

  return { ok: true, syncedAt, source: 'supabase' };
}

async function mirrorRelationalTables(ownerId: string, state: CRMState): Promise<void> {
  if (!supabase) return;

  const workspaceIds = new Set(state.workspaces.map((w) => w.id));
  const companyIds = new Set(state.companies.map((c) => c.id));
  const contactIds = new Set(state.contacts.map((c) => c.id));
  const dealIds = new Set(state.deals.map((d) => d.id));
  const proposalIds = new Set(state.proposals.map((p) => p.id));

  if (state.workspaces.length > 0) {
    await supabase.from('workspaces').upsert(
      state.workspaces.map((w) => ({
        id: w.id,
        owner_id: ownerId,
        name: w.name,
        industry: w.industry,
        business_type: w.businessType ?? null,
        team_size: w.teamSize ?? null,
        time_zone: w.timeZone ?? null,
        invite_code: w.inviteCode ?? null,
        currency: w.currency,
        plan: w.plan,
        created_at: w.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const companies = state.companies.filter((c) => workspaceIds.has(c.workspaceId));
  if (companies.length > 0) {
    await supabase.from('companies').upsert(
      companies.map((c) => ({
        id: c.id,
        owner_id: ownerId,
        workspace_id: c.workspaceId,
        name: c.name,
        industry: c.industry,
        website: c.website,
        size: c.size,
        annual_revenue: c.annualRevenue,
        location: c.location,
        notes: c.notes,
        created_at: c.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const leads = state.leads.filter((l) => workspaceIds.has(l.workspaceId));
  if (leads.length > 0) {
    await supabase.from('leads').upsert(
      leads.map((l) => ({
        id: l.id,
        owner_id: ownerId,
        workspace_id: l.workspaceId,
        name: l.name,
        email: l.email,
        phone: l.phone,
        title: l.title,
        company_name: l.companyName,
        company_id: l.companyId && companyIds.has(l.companyId) ? l.companyId : null,
        source: l.source,
        status: l.status,
        priority: l.priority,
        score: l.score,
        score_reasoning: l.scoreReasoning ?? null,
        estimated_value: l.estimatedValue,
        follow_up_date: l.followUpDate,
        notes: l.notes,
        created_at: l.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const contacts = state.contacts.filter((c) => workspaceIds.has(c.workspaceId));
  if (contacts.length > 0) {
    await supabase.from('contacts').upsert(
      contacts.map((c) => ({
        id: c.id,
        owner_id: ownerId,
        workspace_id: c.workspaceId,
        name: c.name,
        email: c.email,
        phone: c.phone,
        title: c.title,
        company_id: c.companyId && companyIds.has(c.companyId) ? c.companyId : null,
        sentiment: c.sentiment,
        last_contacted_at: c.lastContactedAt,
        notes: c.notes,
        tags: c.tags ?? [],
        created_at: c.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const deals = state.deals.filter((d) => workspaceIds.has(d.workspaceId));
  if (deals.length > 0) {
    await supabase.from('deals').upsert(
      deals.map((d) => ({
        id: d.id,
        owner_id: ownerId,
        workspace_id: d.workspaceId,
        title: d.title,
        company_id: d.companyId && companyIds.has(d.companyId) ? d.companyId : null,
        contact_id: d.contactId && contactIds.has(d.contactId) ? d.contactId : null,
        stage_id: d.stageId,
        value: d.value,
        expected_close_date: d.expectedCloseDate,
        probability: d.probability,
        status: d.status,
        notes: d.notes,
        created_at: d.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const tasks = state.tasks.filter((t) => workspaceIds.has(t.workspaceId));
  if (tasks.length > 0) {
    await supabase.from('tasks').upsert(
      tasks.map((t) => ({
        id: t.id,
        owner_id: ownerId,
        workspace_id: t.workspaceId,
        title: t.title,
        type: t.type,
        due_date: t.dueDate,
        due_time: t.dueTime,
        priority: t.priority,
        completed: t.completed,
        related_type: t.relatedType ?? null,
        related_id: t.relatedId ?? null,
        notes: t.notes,
      })),
      { onConflict: 'id' }
    );
  }

  const proposals = state.proposals.filter((p) => workspaceIds.has(p.workspaceId));
  if (proposals.length > 0) {
    await supabase.from('proposals').upsert(
      proposals.map((p) => ({
        id: p.id,
        owner_id: ownerId,
        workspace_id: p.workspaceId,
        title: p.title,
        company_id: p.companyId && companyIds.has(p.companyId) ? p.companyId : null,
        deal_id: p.dealId && dealIds.has(p.dealId) ? p.dealId : null,
        amount: p.amount,
        status: p.status,
        valid_until: p.validUntil,
        summary: p.summary,
        created_at: p.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const invoices = state.invoices.filter((i) => workspaceIds.has(i.workspaceId));
  if (invoices.length > 0) {
    await supabase.from('invoices').upsert(
      invoices.map((i) => ({
        id: i.id,
        owner_id: ownerId,
        workspace_id: i.workspaceId,
        invoice_number: i.invoiceNumber,
        company_id: i.companyId && companyIds.has(i.companyId) ? i.companyId : null,
        proposal_id: i.proposalId && proposalIds.has(i.proposalId) ? i.proposalId : null,
        amount: i.amount,
        status: i.status,
        due_date: i.dueDate,
        paid_at: i.paidAt ?? null,
        created_at: i.createdAt || new Date().toISOString(),
      })),
      { onConflict: 'id' }
    );
  }

  const workflows = state.workflows.filter((w) => workspaceIds.has(w.workspaceId));
  if (workflows.length > 0) {
    await supabase.from('workflows').upsert(
      workflows.map((w) => ({
        id: w.id,
        owner_id: ownerId,
        workspace_id: w.workspaceId,
        name: w.name,
        trigger_event: w.trigger,
        condition_text: w.condition,
        action_text: w.action,
        active: w.active,
        executions_count: w.executionsCount,
        last_run_at: w.lastRunAt ?? null,
      })),
      { onConflict: 'id' }
    );
  }
}

/**
 * Direct Supabase CRUD helpers for individual CRM tables (no Express server needed).
 */
export async function listResourceFromSupabase<T = Record<string, unknown>>(
  resource: SupabaseTableResource,
  workspaceId?: string
): Promise<{ items: T[]; total: number }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  let query = supabase.from(resource).select('*');
  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const items = (data || []) as T[];
  return { items, total: items.length };
}

export async function createResourceInSupabase<T = Record<string, unknown>>(
  resource: SupabaseTableResource,
  payload: Record<string, unknown>
): Promise<{ item: T }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await getAuthenticatedSupabaseUser();
  if (!user) throw new Error('Sign in to save records to Supabase.');

  const row = { ...payload, owner_id: user.id };
  const { data, error } = await supabase.from(resource).insert(row).select('*').single();
  if (error) throw new Error(error.message);
  return { item: data as T };
}

export async function updateResourceInSupabase<T = Record<string, unknown>>(
  resource: SupabaseTableResource,
  id: string,
  patch: Record<string, unknown>
): Promise<{ item: T }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from(resource).update(patch).eq('id', id).select('*').single();
  if (error) throw new Error(error.message);
  return { item: data as T };
}

export async function deleteResourceFromSupabase(
  resource: SupabaseTableResource,
  id: string
): Promise<{ deleted: boolean; id: string }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from(resource).delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { deleted: true, id };
}
