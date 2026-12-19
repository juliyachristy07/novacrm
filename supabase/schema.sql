-- =============================================================================
-- NOVACRM — Complete Supabase Database Setup Script
-- Project: https://supabase.com/dashboard/project/pqqirczgsrqolvdypgpa
--
-- HOW TO USE (No coding needed):
-- 1. Open your Supabase dashboard -> click "SQL Editor" in the left menu
-- 2. Click "New query"
-- 3. Paste this ENTIRE file into the editor
-- 4. Click "Run" (green button)
-- =============================================================================

-- Enable UUID helper
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. User Profiles (linked automatically to Supabase Auth)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  title text not null default 'Founder & Owner',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Automatically create a profile row whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. Primary Workspace Cloud Sync Table (used immediately by NOVACRM app)
--    Stores each user's full CRM workspace snapshot securely with RLS.
-- -----------------------------------------------------------------------------
create table if not exists public.crm_workspace_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.crm_workspace_snapshots enable row level security;

drop policy if exists "Users can view own workspace snapshot" on public.crm_workspace_snapshots;
create policy "Users can view own workspace snapshot"
  on public.crm_workspace_snapshots for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own workspace snapshot" on public.crm_workspace_snapshots;
create policy "Users can insert own workspace snapshot"
  on public.crm_workspace_snapshots for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace snapshot" on public.crm_workspace_snapshots;
create policy "Users can update own workspace snapshot"
  on public.crm_workspace_snapshots for update
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Structured Relational CRM Tables (for future SQL reports, n8n, or dashboards)
-- -----------------------------------------------------------------------------
create table if not exists public.workspaces (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  name text not null,
  industry text not null default 'Consulting',
  business_type text,
  team_size text,
  time_zone text,
  invite_code text,
  currency text not null default 'USD',
  plan text not null default 'Growth',
  created_at timestamptz not null default now()
);

create table if not exists public.companies (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  industry text not null default '',
  website text not null default '',
  size text not null default '',
  annual_revenue numeric not null default 0,
  location text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  email text not null default '',
  phone text not null default '',
  title text not null default '',
  company_name text not null default '',
  company_id text references public.companies (id) on delete set null,
  source text not null default 'Inbound Web',
  status text not null default 'New',
  priority text not null default 'Medium',
  score integer not null default 50,
  score_reasoning text,
  estimated_value numeric not null default 0,
  follow_up_date text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  email text not null default '',
  phone text not null default '',
  title text not null default '',
  company_id text references public.companies (id) on delete set null,
  sentiment text not null default 'Neutral',
  last_contacted_at text not null default '',
  notes text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.deals (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  title text not null,
  company_id text references public.companies (id) on delete set null,
  contact_id text references public.contacts (id) on delete set null,
  stage_id text not null default '',
  value numeric not null default 0,
  expected_close_date text not null default '',
  probability integer not null default 25,
  status text not null default 'Open',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  title text not null,
  type text not null default 'Follow-up',
  due_date text not null default '',
  due_time text not null default '',
  priority text not null default 'Medium',
  completed boolean not null default false,
  related_type text,
  related_id text,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  title text not null,
  company_id text references public.companies (id) on delete set null,
  deal_id text references public.deals (id) on delete set null,
  amount numeric not null default 0,
  status text not null default 'Draft',
  valid_until text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  invoice_number text not null,
  company_id text references public.companies (id) on delete set null,
  proposal_id text references public.proposals (id) on delete set null,
  amount numeric not null default 0,
  status text not null default 'Draft',
  due_date text not null default '',
  paid_at text,
  created_at timestamptz not null default now()
);

create table if not exists public.workflows (
  id text primary key,
  owner_id uuid references auth.users (id) on delete cascade,
  workspace_id text not null references public.workspaces (id) on delete cascade,
  name text not null,
  trigger_event text not null,
  condition_text text not null default '',
  action_text text not null default '',
  active boolean not null default true,
  executions_count integer not null default 0,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on every relational table
alter table public.workspaces enable row level security;
alter table public.companies enable row level security;
alter table public.leads enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.tasks enable row level security;
alter table public.proposals enable row level security;
alter table public.invoices enable row level security;
alter table public.workflows enable row level security;

-- Owner-scoped access policies (each user only sees & edits their own records)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'workspaces', 'companies', 'leads', 'contacts',
    'deals', 'tasks', 'proposals', 'invoices', 'workflows'
  ]
  loop
    execute format('drop policy if exists "owner_all_%I" on public.%I;', tbl, tbl);
    execute format(
      'create policy "owner_all_%I" on public.%I for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);',
      tbl, tbl
    );
  end loop;
end $$;

-- Helpful indexes for fast filtering
create index if not exists idx_leads_workspace on public.leads (workspace_id);
create index if not exists idx_contacts_workspace on public.contacts (workspace_id);
create index if not exists idx_companies_workspace on public.companies (workspace_id);
create index if not exists idx_deals_workspace on public.deals (workspace_id);
create index if not exists idx_tasks_workspace on public.tasks (workspace_id);
create index if not exists idx_proposals_workspace on public.proposals (workspace_id);
create index if not exists idx_invoices_workspace on public.invoices (workspace_id);
create index if not exists idx_workflows_workspace on public.workflows (workspace_id);
