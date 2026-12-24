-- KIVOPAY 0001: tables, constraints, indexes
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  currency char(3) not null default 'PHP',
  timezone text not null default 'Asia/Manila',
  is_admin boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.plans (
  code text primary key,
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  features text[] not null default '{}',
  max_business int not null default 0 check (max_business >= 0),
  max_budgets int check (max_budgets >= 0),   -- null = unlimited
  max_goals int check (max_goals >= 0),
  is_active boolean not null default true,
  sort int not null default 0
);

create table public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  plan_code text not null default 'free' references public.plans(code),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code text not null references public.plans(code),
  amount numeric(10,2) not null default 0,
  method text not null check (method in ('gcash','maya','bank')),
  reference_no text not null check (char_length(reference_no) between 4 and 60),
  proof_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  period_end timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index payments_reference_once on public.payments (method, lower(reference_no)) where status <> 'rejected';
create index on public.payments (user_id, created_at desc);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('personal','business')),
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create unique index one_personal_per_user on public.workspaces (owner_id) where type = 'personal';
create index on public.workspaces (owner_id);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  type text not null default 'cash' check (type in ('cash','bank','ewallet','savings','credit')),
  opening_balance numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create index on public.accounts (workspace_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('income','expense')),
  unique (id, workspace_id),
  unique (workspace_id, kind, name)
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  type text not null check (type in ('customer','supplier')),
  name text not null check (char_length(name) between 1 and 120),
  email text, phone text, notes text,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create index on public.contacts (workspace_id, type);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  direction text not null check (direction in ('receivable','payable')),
  contact_id uuid not null,
  number text not null check (char_length(number) between 1 and 40),
  issue_date date not null,
  due_date date not null,
  total numeric(14,2) not null check (total > 0),
  is_void boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  check (due_date >= issue_date),
  unique (id, workspace_id),
  unique (workspace_id, direction, number),
  foreign key (contact_id, workspace_id) references public.contacts(id, workspace_id)
);
create index on public.invoices (workspace_id, direction, due_date);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  direction text not null default 'i_owe' check (direction in ('i_owe','owed_to_me')),
  name text not null check (char_length(name) between 1 and 120),
  principal numeric(14,2) not null check (principal > 0),
  due_date date,
  created_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create index on public.debts (workspace_id);

create table public.recurring (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  account_id uuid not null,
  category_id uuid,
  amount numeric(14,2) not null check (amount > 0),
  description text not null default '',
  frequency text not null check (frequency in ('weekly','monthly','yearly')),
  start_date date not null,
  runs int not null default 0,
  next_date date,
  active boolean not null default true,
  unique (id, workspace_id),
  foreign key (account_id, workspace_id) references public.accounts(id, workspace_id),
  foreign key (category_id, workspace_id) references public.categories(id, workspace_id) on delete set null (category_id)
);
create index on public.recurring (workspace_id, next_date) where active;

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  type text not null check (type in ('income','expense','transfer')),
  account_id uuid not null,
  to_account_id uuid,
  category_id uuid,
  contact_id uuid,
  invoice_id uuid,
  debt_id uuid,
  recurring_id uuid,
  recurring_date date,
  amount numeric(14,2) not null check (amount > 0),
  txn_date date not null default ((now() at time zone 'Asia/Manila')::date),
  description text not null default '' check (char_length(description) <= 300),
  receipt_path text,
  created_at timestamptz not null default now(),
  check ((type = 'transfer') = (to_account_id is not null)),
  check (to_account_id is null or to_account_id <> account_id),
  check (type <> 'transfer' or (category_id is null and invoice_id is null and debt_id is null)),
  check (invoice_id is null or debt_id is null),
  unique (recurring_id, recurring_date),
  -- composite keys make cross-workspace references impossible
  foreign key (account_id, workspace_id) references public.accounts(id, workspace_id),
  foreign key (to_account_id, workspace_id) references public.accounts(id, workspace_id),
  foreign key (category_id, workspace_id) references public.categories(id, workspace_id) on delete set null (category_id),
  foreign key (contact_id, workspace_id) references public.contacts(id, workspace_id) on delete set null (contact_id),
  foreign key (invoice_id, workspace_id) references public.invoices(id, workspace_id),
  foreign key (debt_id, workspace_id) references public.debts(id, workspace_id),
  foreign key (recurring_id, workspace_id) references public.recurring(id, workspace_id) on delete set null (recurring_id)
);
create index on public.transactions (workspace_id, txn_date desc);
create index on public.transactions (account_id);
create index on public.transactions (to_account_id) where to_account_id is not null;
create index on public.transactions (invoice_id) where invoice_id is not null;
create index on public.transactions (debt_id) where debt_id is not null;
create index on public.transactions (category_id);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),   -- per calendar month
  unique (workspace_id, category_id),
  foreign key (category_id, workspace_id) references public.categories(id, workspace_id) on delete cascade
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  target numeric(14,2) not null check (target > 0),
  saved numeric(14,2) not null default 0 check (saved >= 0),
  target_date date
);
create index on public.goals (workspace_id);

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  amount numeric(14,2) not null check (amount > 0),
  category_id uuid,
  frequency text not null default 'monthly' check (frequency in ('once','weekly','monthly','yearly')),
  next_due date not null,
  is_subscription boolean not null default false,
  is_paid boolean not null default false,
  foreign key (category_id, workspace_id) references public.categories(id, workspace_id) on delete set null (category_id)
);
create index on public.bills (workspace_id, next_due);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  dedupe_key text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index on public.notifications (user_id, created_at desc);

create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  action text not null,
  entity text not null,
  created_at timestamptz not null default now()
);
create index on public.activity_log (created_at desc);
