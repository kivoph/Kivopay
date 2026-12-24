-- KIVOPAY database setup: run ONCE in the SQL Editor of an EMPTY project
begin;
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
-- KIVOPAY 0002: helper functions, triggers, views, RPCs, RLS

create function public.manila_today() returns date language sql stable as
$$ select (now() at time zone 'Asia/Manila')::date $$;

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and is_admin and not is_suspended) $$;

create function public.active_user() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and not is_suspended) $$;

-- the plan in force right now (expired paid plans fall back to free)
create function public.effective_plan(uid uuid) returns public.plans language sql stable security definer set search_path = public as
$$ select p.* from plans p where p.code = coalesce(
     (select plan_code from subscriptions s where s.user_id = uid
       and (s.plan_code = 'free' or s.current_period_end > now())), 'free') $$;

create function public.my_plan() returns public.plans language sql stable security definer set search_path = public as
$$ select * from effective_plan(auth.uid()) $$;

create function public.owns_ws(ws uuid) returns boolean language sql stable security definer set search_path = public as
$$ select active_user() and exists(select 1 from workspaces where id = ws and owner_id = auth.uid()) $$;

-- may the current user write this kind of record in this workspace?
create function public.can_write(ws uuid, premium boolean) returns boolean language sql stable security definer set search_path = public as
$$ select owns_ws(ws) and exists(
     select 1 from workspaces w, effective_plan(w.owner_id) p
     where w.id = ws and case
       when w.type = 'business' then 'business' = any(p.features)
       when premium then 'personal_premium' = any(p.features)
       else true end) $$;

-- ---------- defaults ----------
create function public.seed_workspace() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into categories(workspace_id, kind, name)
  select new.id, k, n from (values
    ('income', case when new.type='business' then 'Sales' else 'Salary' end),
    ('income', case when new.type='business' then 'Services' else 'Side income' end),
    ('income','Other income'),
    ('expense', case when new.type='business' then 'Cost of goods' else 'Food' end),
    ('expense', case when new.type='business' then 'Payroll' else 'Grocery' end),
    ('expense', case when new.type='business' then 'Rent' else 'Transport' end),
    ('expense','Utilities'), ('expense','Other expense')) v(k,n);
  insert into accounts(workspace_id, name, type) values (new.id, 'Cash', 'cash');
  return new;
end $$;
create trigger seed_workspace after insert on public.workspaces for each row execute function public.seed_workspace();

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, email, full_name)
  values (new.id, coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'full_name',''),120));
  insert into subscriptions(user_id) values (new.id);
  insert into workspaces(owner_id, type, name) values (new.id, 'personal', 'Personal');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- plan limits ----------
create function public.enforce_limits() returns trigger language plpgsql security definer set search_path = public as $$
declare p plans; uid uuid; n int; lim int;
begin
  if tg_table_name = 'workspaces' then
    if new.type <> 'business' then return new; end if;
    uid := new.owner_id;
  else
    select owner_id into uid from workspaces where id = new.workspace_id;
  end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));  -- no racing past the limit
  p := effective_plan(uid);
  if tg_table_name = 'workspaces' then
    lim := p.max_business;
    select count(*) into n from workspaces where owner_id = uid and type = 'business';
  elsif tg_table_name = 'budgets' then
    lim := p.max_budgets;
    select count(*) into n from budgets b join workspaces w on w.id=b.workspace_id where w.owner_id=uid and w.type='personal';
  else
    lim := p.max_goals;
    select count(*) into n from goals g join workspaces w on w.id=g.workspace_id where w.owner_id=uid and w.type='personal';
  end if;
  if tg_table_name <> 'workspaces' then
    if (select type from workspaces where id = new.workspace_id) = 'business' then return new; end if;
  end if;
  if lim is not null and n >= lim then raise exception 'Plan limit reached. Upgrade your plan to add more.'; end if;
  return new;
end $$;
create trigger limit_ws before insert on public.workspaces for each row execute function public.enforce_limits();
create trigger limit_budgets before insert on public.budgets for each row execute function public.enforce_limits();
create trigger limit_goals before insert on public.goals for each row execute function public.enforce_limits();

-- ---------- money integrity ----------
create function public.check_transaction() returns trigger language plpgsql security definer set search_path = public as $$
declare inv invoices; d debts; paid numeric;
begin
  if new.category_id is not null and
     (select kind from categories where id = new.category_id) is distinct from new.type then
    raise exception 'Category does not match the transaction type';
  end if;
  if new.invoice_id is not null then
    select * into inv from invoices where id = new.invoice_id for update;
    if inv.is_void then raise exception 'Invoice is void'; end if;
    if new.type <> (case inv.direction when 'receivable' then 'income' else 'expense' end) then
      raise exception 'Wrong payment type for this invoice'; end if;
    select coalesce(sum(amount),0) into paid from transactions where invoice_id = new.invoice_id and id <> new.id;
    if paid + new.amount > inv.total then raise exception 'Payment is more than the invoice balance'; end if;
  end if;
  if new.debt_id is not null then
    select * into d from debts where id = new.debt_id for update;
    if new.type <> (case d.direction when 'i_owe' then 'expense' else 'income' end) then
      raise exception 'Wrong payment type for this debt'; end if;
    select coalesce(sum(amount),0) into paid from transactions where debt_id = new.debt_id and id <> new.id;
    if paid + new.amount > d.principal then raise exception 'Payment is more than the debt balance'; end if;
  end if;
  if new.receipt_path is not null and split_part(new.receipt_path,'/',1) <> new.workspace_id::text then
    raise exception 'Invalid receipt path'; end if;
  return new;
end $$;
create trigger check_transaction before insert or update on public.transactions for each row execute function public.check_transaction();

-- records can never be moved to another workspace
create function public.lock_workspace() returns trigger language plpgsql as $$
begin
  if new.workspace_id <> old.workspace_id then raise exception 'Records cannot move between workspaces'; end if;
  return new;
end $$;

create function public.guard_invoice() returns trigger language plpgsql security definer set search_path = public as $$
declare paid numeric;
begin
  select coalesce(sum(amount),0) into paid from transactions where invoice_id = old.id;
  if paid > 0 and (new.direction <> old.direction or new.total < paid or new.is_void) then
    raise exception 'This invoice already has payments'; end if;
  return new;
end $$;
create trigger guard_invoice before update on public.invoices for each row execute function public.guard_invoice();

create function public.guard_debt() returns trigger language plpgsql security definer set search_path = public as $$
declare paid numeric;
begin
  select coalesce(sum(amount),0) into paid from transactions where debt_id = old.id;
  if paid > 0 and (new.direction <> old.direction or new.principal < paid) then
    raise exception 'This debt already has payments'; end if;
  return new;
end $$;
create trigger guard_debt before update on public.debts for each row execute function public.guard_debt();

-- ---------- payments and subscriptions ----------
create function public.prepare_payment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select price into new.amount from plans where code = new.plan_code and is_active and price > 0;
  if new.amount is null then raise exception 'Plan is not available'; end if;
  new.status := 'pending'; new.period_end := null; new.reviewed_by := null; new.reviewed_at := null;
  new.created_at := now();
  if (select count(*) from payments where user_id = new.user_id and status='pending') >= 3 then
    raise exception 'You already have payments waiting for review'; end if;
  return new;
end $$;
create trigger prepare_payment before insert on public.payments for each row execute function public.prepare_payment();

create function public.review_payment(payment uuid, approve boolean) returns void language plpgsql security definer set search_path = public as $$
declare pay payments; sub subscriptions; ends timestamptz;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into pay from payments where id = payment for update;
  if pay.id is null or pay.status <> 'pending' then raise exception 'Payment already reviewed'; end if;
  if approve then
    select * into sub from subscriptions where user_id = pay.user_id for update;
    ends := case when sub.plan_code = pay.plan_code and sub.current_period_end > now()
                 then sub.current_period_end else now() end + interval '1 month';
    update subscriptions set plan_code = pay.plan_code, current_period_end = ends, updated_at = now() where user_id = pay.user_id;
  end if;
  update payments set status = case when approve then 'approved' else 'rejected' end,
    period_end = ends, reviewed_by = auth.uid(), reviewed_at = now() where id = payment;
  insert into notifications(user_id, title, body, dedupe_key) values (pay.user_id,
    case when approve then 'Payment approved' else 'Payment rejected' end,
    'Reference ' || pay.reference_no, 'pay:' || pay.id);
end $$;

create function public.admin_set_subscription(target uuid, plan text, ends timestamptz) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update subscriptions set plan_code = plan, current_period_end = case when plan='free' then null else ends end, updated_at = now() where user_id = target;
end $$;

create function public.admin_set_suspended(target uuid, suspended boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if target = auth.uid() then raise exception 'You cannot suspend yourself'; end if;
  update profiles set is_suspended = suspended where id = target;
end $$;

-- ---------- views (security_invoker: RLS of the caller applies) ----------
create view public.account_balances with (security_invoker = true) as
select a.*, a.opening_balance
  + coalesce((select sum(case when t.type='income' then t.amount else -t.amount end) from transactions t where t.account_id = a.id),0)
  + coalesce((select sum(t.amount) from transactions t where t.to_account_id = a.id),0) as balance
from accounts a;

create view public.invoice_status with (security_invoker = true) as
select i.*, c.name as contact_name, p.paid, i.total - p.paid as balance,
  case when i.is_void then 'void' when p.paid >= i.total then 'paid'
       when i.due_date < manila_today() then 'overdue' when p.paid > 0 then 'partial' else 'open' end as status
from invoices i join contacts c on c.id = i.contact_id
cross join lateral (select coalesce(sum(amount),0) as paid from transactions t where t.invoice_id = i.id) p;

create view public.debt_status with (security_invoker = true) as
select d.*, p.paid, d.principal - p.paid as balance from debts d
cross join lateral (select coalesce(sum(amount),0) as paid from transactions t where t.debt_id = d.id) p;

-- ---------- reporting ----------
-- Transfers are excluded. Debt repayments move cash but are not income or expense.
create function public.report_totals(ws uuid[], from_date date, to_date date)
returns table(day date, type text, category text, total numeric) language sql stable security invoker set search_path = public as $$
  select t.txn_date, t.type, coalesce(c.name,'Uncategorized'), sum(t.amount)
  from transactions t left join categories c on c.id = t.category_id
  where t.workspace_id = any(ws) and t.txn_date between from_date and to_date
    and t.type <> 'transfer' and t.debt_id is null
  group by 1,2,3 order by 1,2,3 $$;

-- ---------- recurring and bills ----------
create function public.init_recurring() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.runs := 0; new.next_date := new.start_date;
  elsif new.start_date <> old.start_date or new.frequency <> old.frequency then
    new.runs := 0; new.next_date := new.start_date;
  end if;
  return new;
end $$;
create trigger init_recurring before insert or update on public.recurring for each row execute function public.init_recurring();

create function public.step(f text) returns interval language sql immutable as
$$ select case f when 'weekly' then interval '7 days' when 'yearly' then interval '1 year' else interval '1 month' end $$;

create function public.run_due_recurring() returns int language plpgsql security invoker set search_path = public as $$
declare r recurring; n int := 0; made int; guard int;
begin
  for r in select * from recurring where active and next_date <= manila_today()
           and can_write(workspace_id, true) for update skip locked loop
    guard := 0;
    while r.next_date <= manila_today() and guard < 120 loop
      insert into transactions(workspace_id,type,account_id,category_id,amount,description,txn_date,recurring_id,recurring_date)
      values (r.workspace_id,r.type,r.account_id,r.category_id,r.amount,r.description,r.next_date,r.id,r.next_date)
      on conflict (recurring_id, recurring_date) do nothing;
      get diagnostics made = row_count; n := n + made;
      r.runs := r.runs + 1; guard := guard + 1;
      -- computed from start_date so a 31st does not drift to the 28th
      r.next_date := (r.start_date + step(r.frequency) * r.runs)::date;
    end loop;
    update recurring set runs = r.runs, next_date = r.next_date where id = r.id;
  end loop;
  return n;
end $$;

create function public.pay_bill(bill uuid, account uuid) returns void language plpgsql security invoker set search_path = public as $$
declare b bills;
begin
  select * into b from bills where id = bill for update;
  if b.id is null or b.is_paid then raise exception 'Bill not found or already paid'; end if;
  insert into transactions(workspace_id,type,account_id,category_id,amount,description)
  values (b.workspace_id,'expense',account,b.category_id,b.amount,b.name);
  if b.frequency = 'once' then update bills set is_paid = true where id = b.id;
  else update bills set next_due = (b.next_due + step(b.frequency))::date where id = b.id;
  end if;
end $$;

create function public.refresh_notifications() returns void language plpgsql security definer set search_path = public as $$
begin
  if not active_user() then return; end if;
  insert into notifications(user_id,title,body,dedupe_key)
  select auth.uid(), 'Bill due: ' || b.name, w.name || ' - due ' || to_char(b.next_due,'Mon DD'), 'bill:'||b.id||':'||b.next_due
  from bills b join workspaces w on w.id=b.workspace_id
  where w.owner_id=auth.uid() and not b.is_paid and b.next_due <= manila_today()+3
  union all
  select auth.uid(), 'Overdue invoice ' || i.number, w.name || ' - due ' || to_char(i.due_date,'Mon DD'), 'inv:'||i.id
  from invoices i join workspaces w on w.id=i.workspace_id
  where w.owner_id=auth.uid() and not i.is_void and i.due_date < manila_today()
    and i.total > coalesce((select sum(amount) from transactions where invoice_id=i.id),0)
  union all
  select auth.uid(), 'Budget alert: ' || c.name, w.name || ' - 80% or more used',
         'budget:'||b.id||':'||to_char(manila_today(),'YYYY-MM')
  from budgets b join workspaces w on w.id=b.workspace_id join categories c on c.id=b.category_id
  where w.owner_id=auth.uid() and b.amount*0.8 <= (select coalesce(sum(amount),0) from transactions t
    where t.category_id=b.category_id and t.debt_id is null
      and t.txn_date between date_trunc('month',manila_today())::date
      and (date_trunc('month',manila_today()) + interval '1 month - 1 day')::date)
  on conflict (user_id, dedupe_key) do nothing;
end $$;

-- ---------- activity log (table and action only, never amounts) ----------
create function public.log_activity() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and exists(select 1 from profiles where id = auth.uid()) then
    insert into activity_log(user_id, action, entity) values (auth.uid(), lower(tg_op), tg_table_name);
  end if;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['accounts','categories','contacts','invoices','debts','recurring','transactions','budgets','goals','bills'] loop
    execute format('create trigger lock_workspace before update on public.%I for each row execute function public.lock_workspace()', t);
    execute format('create trigger log_activity after insert or update or delete on public.%I for each row execute function public.log_activity()', t);
  end loop;
  execute 'create trigger log_activity after insert or update on public.payments for each row execute function public.log_activity()';
end $$;

-- ---------- row level security ----------
do $$ declare t text; premium text; begin
  foreach t in array array['profiles','plans','subscriptions','payments','workspaces','accounts','categories','contacts','invoices','debts','recurring','transactions','budgets','goals','bills','notifications','activity_log'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  foreach t in array array['accounts','categories','contacts','invoices','debts','recurring','transactions','budgets','goals','bills'] loop
    premium := case when t in ('debts','recurring','bills') then 'true' else 'false' end;
    execute format('create policy sel on public.%I for select to authenticated using (owns_ws(workspace_id))', t);
    execute format('create policy del on public.%I for delete to authenticated using (owns_ws(workspace_id))', t);
    execute format('create policy ins on public.%I for insert to authenticated with check (can_write(workspace_id, %s))', t, premium);
    execute format('create policy upd on public.%I for update to authenticated using (owns_ws(workspace_id)) with check (can_write(workspace_id, %s))', t, premium);
  end loop;
end $$;

create policy sel on public.profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy sel on public.plans for select to anon, authenticated using (true);
create policy adm on public.plans for update to authenticated using (is_admin()) with check (is_admin());
create policy sel on public.subscriptions for select to authenticated using (user_id = auth.uid() or is_admin());
create policy sel on public.payments for select to authenticated using (user_id = auth.uid() or is_admin());
create policy ins on public.payments for insert to authenticated with check (user_id = auth.uid() and active_user());
create policy sel on public.workspaces for select to authenticated using (owner_id = auth.uid() and active_user());
create policy ins on public.workspaces for insert to authenticated with check (owner_id = auth.uid() and type = 'business' and active_user());
create policy upd on public.workspaces for update to authenticated using (owns_ws(id)) with check (owner_id = auth.uid());
create policy del on public.workspaces for delete to authenticated using (owns_ws(id) and type = 'business');
create policy sel on public.notifications for select to authenticated using (user_id = auth.uid());
create policy upd on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sel on public.activity_log for select to authenticated using (is_admin());

-- column-level locks: users cannot make themselves admin, change type/owner, etc.
revoke insert, update, delete on public.profiles, public.subscriptions, public.activity_log from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;
revoke update, delete on public.payments from anon, authenticated;
revoke update on public.workspaces from anon, authenticated;
grant update (name) on public.workspaces to authenticated;
revoke insert, update, delete on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke execute on function public.effective_plan(uuid) from public, anon, authenticated;

-- spending per category, used by budgets
create function public.category_spend(ws uuid[], from_date date, to_date date)
returns table(category_id uuid, total numeric) language sql stable security invoker set search_path = public as
$$ select t.category_id, sum(t.amount) from transactions t
   where t.workspace_id = any(ws) and t.type = 'expense' and t.debt_id is null
     and t.txn_date between from_date and to_date and t.category_id is not null
   group by 1 $$;

-- daily cap on paid AI calls, enforced in the database
create table public.ai_usage (user_id uuid references public.profiles(id) on delete cascade, day date, n int not null default 0, primary key (user_id, day));
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
create function public.use_ai_quota(daily int) returns boolean language plpgsql security definer set search_path = public as $$
declare used int;
begin
  if not active_user() or not 'ai' = any((effective_plan(auth.uid())).features) then return false; end if;
  insert into ai_usage values (auth.uid(), manila_today(), 1)
  on conflict (user_id, day) do update set n = ai_usage.n + 1 returning n into used;
  return used <= least(daily, 30);
end $$;

create function public.admin_stats() returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from profiles),
    'paid', (select count(*) from subscriptions where plan_code <> 'free' and current_period_end > now()),
    'revenue', (select coalesce(sum(amount),0) from payments where status='approved'),
    'pending', (select count(*) from payments where status='pending'),
    'monthly', (select coalesce(json_agg(x order by x.month),'[]') from (
        select to_char(reviewed_at at time zone 'Asia/Manila','YYYY-MM') as month, sum(amount) as total
        from payments where status='approved' group by 1) x));
end $$;
-- KIVOPAY 0003: plans and private file storage
insert into public.plans (code,name,price,features,max_business,max_budgets,max_goals,sort) values
 ('free','Free',0,'{}',0,3,2,1),
 ('personal_pro','Personal Pro',99,'{personal_premium,export}',0,null,null,2),
 ('business_pro','Business Pro',199,'{business,export}',3,3,2,3),
 ('complete','Complete',299,'{personal_premium,business,export,combined,ai}',10,null,null,4);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('receipts','receipts',false,5242880,'{image/jpeg,image/png,image/webp,application/pdf}'),
 ('proofs','proofs',false,5242880,'{image/jpeg,image/png,image/webp,application/pdf}');

-- receipts/<workspace_id>/<file>
create function public.path_ws(name text) returns uuid language sql immutable as
$$ select case when split_part(name,'/',1) ~ '^[0-9a-f-]{36}$' then split_part(name,'/',1)::uuid end $$;

create policy receipts_read on storage.objects for select to authenticated
  using (bucket_id='receipts' and public.owns_ws(public.path_ws(name)));
create policy receipts_add on storage.objects for insert to authenticated
  with check (bucket_id='receipts' and public.can_write(public.path_ws(name), true));
create policy receipts_del on storage.objects for delete to authenticated
  using (bucket_id='receipts' and public.owns_ws(public.path_ws(name)));

-- proofs/<user_id>/<file>
create policy proofs_read on storage.objects for select to authenticated
  using (bucket_id='proofs' and (split_part(name,'/',1) = auth.uid()::text or public.is_admin()));
create policy proofs_add on storage.objects for insert to authenticated
  with check (bucket_id='proofs' and split_part(name,'/',1) = auth.uid()::text);

-- KIVOPAY 0004: signed-out visitors cannot call internal functions
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.prorettype = 'trigger'::regtype as is_trigger
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.is_trigger then execute format('revoke execute on function %s from authenticated', f.sig);
    elsif f.sig <> 'public.effective_plan(uuid)'::regprocedure then execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
alter function public.manila_today() set search_path = public;
alter function public.step(text) set search_path = public;
alter function public.init_recurring() set search_path = public;
alter function public.lock_workspace() set search_path = public;
alter function public.path_ws(text) set search_path = public;

commit;
