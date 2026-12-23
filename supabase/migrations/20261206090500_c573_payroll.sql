-- C573: payroll (docs/29 section 2, adopted as the lead's proposals). The accountant prepares a month and checks it; the
-- principal approves it; the office marks it paid with the bank's reference. A paid month never changes.
--
--   - NO STATUTORY NUMBER IS HERE. payroll_statutory_rules (provident fund, ESI) and payroll_pt_slabs (professional tax,
--     a table per state) are dated rows with their source text, typed by NetCyberAI in Control (the platform role) or,
--     for the slabs, by the school. They are append-only: a change is a new row from a new date. Nothing is seeded.
--   - Money is bigint paise (amount_minor, *_minor). Rates are whole basis points (percent_bp, employee_bp). No float.
--   - payroll_payees: every staff user of the school (synced by the app on each draft) and, added by the office, a
--     person with no login (cook, driver, guard). payroll_salary_lines: dated heads (a change is a new row, append-only).
--     payroll_payee_flags: PF / ESI / PT applicability, the PT state, and the monthly TDS carried forward.
--   - payroll_runs: one a school and month, draft -> checked -> approved -> paid, with who did each step. The database
--     holds: the step by role (checked: accountant or school admin; approved: principal or school admin; paid: accountant
--     or school admin), the same person never checks and approves one month, a paid run never changes, and nothing is
--     deleted. payroll_run_events keeps the history (append-only). The lines of a run change only while it is a draft.
--   - payroll_bank_details: the account number and PAN, sealed in the app (AES-256-GCM, the payment credentials' key and
--     scheme, C171) with the last four characters kept beside them. Reached only by the platform role, as the payment
--     credentials are: the app's own role holds no right on the table. The school id is always the caller's verified one.
--
-- Who reads: the accountant, principal and school admin read all of the school's payroll; a person reads their own
-- payslip lines once the month is approved. A teacher, coordinator or the platform role reads nothing else.

create table payroll_settings (
  school_id uuid primary key references schools(school_id),
  lop_basis text not null default 'calendar_days' check (lop_basis in ('calendar_days', 'working_days')),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  foreign key (school_id, updated_by) references users(school_id, user_id)
);

create table payroll_payees (
  payee_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  user_id uuid,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  designation text check (designation is null or char_length(designation) <= 80),
  active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (school_id, payee_id),
  foreign key (school_id, user_id) references users(school_id, user_id),
  foreign key (school_id, created_by) references users(school_id, user_id)
);
create unique index idx_payroll_payees_user on payroll_payees (school_id, user_id) where user_id is not null;

create table payroll_salary_lines (
  line_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  payee_id uuid not null,
  head_name text not null check (char_length(btrim(head_name)) between 1 and 60),
  kind text not null check (kind in ('earning', 'deduction')),
  calc text not null check (calc in ('fixed', 'percent')),
  amount_minor bigint check (amount_minor is null or amount_minor between 0 and 100000000000),
  percent_bp integer check (percent_bp is null or percent_bp between 0 and 1000000),
  of_heads text[],
  counts_for_statutory boolean not null default false,
  effective_from date not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id),
  foreign key (school_id, created_by) references users(school_id, user_id),
  constraint payroll_salary_lines_shape check (
    (calc = 'fixed' and amount_minor is not null and percent_bp is null and of_heads is null)
    or (calc = 'percent' and amount_minor is null and percent_bp is not null and of_heads is not null and cardinality(of_heads) between 1 and 10)
  ),
  constraint payroll_salary_lines_statutory_is_earning check (kind = 'earning' or not counts_for_statutory)
);
create index idx_payroll_salary_lines_payee on payroll_salary_lines (school_id, payee_id, effective_from desc);

-- Platform rows: no school_id. Typed in Control with the notification or Act they come from. Append-only.
create table payroll_statutory_rules (
  rule_id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('pf', 'esi')),
  employee_bp integer not null check (employee_bp between 0 and 10000),
  employer_bp integer not null check (employer_bp between 0 and 10000),
  wage_ceiling_minor bigint check (wage_ceiling_minor is null or wage_ceiling_minor > 0),
  -- cap: contribute on the wage up to the ceiling. cutoff: no contribution at all when the wage is above the ceiling.
  ceiling_mode text not null check (ceiling_mode in ('cap', 'cutoff')),
  source text not null check (char_length(btrim(source)) between 10 and 500),
  effective_from date not null,
  typed_by uuid not null,
  created_at timestamptz not null default now(),
  constraint payroll_statutory_rules_cutoff_needs_ceiling check (ceiling_mode = 'cap' or wage_ceiling_minor is not null)
);
create index idx_payroll_statutory_rules_kind on payroll_statutory_rules (kind, effective_from desc);

-- A professional tax table is the rows sharing (school_id or null, state, effective_from). school_id null: NetCyberAI's.
create table payroll_pt_slabs (
  slab_id uuid primary key default gen_random_uuid(),
  school_id uuid references schools(school_id),
  state text not null check (char_length(btrim(state)) between 2 and 60),
  from_minor bigint not null check (from_minor >= 0),
  to_minor bigint check (to_minor is null or to_minor >= from_minor),
  amount_minor bigint not null check (amount_minor >= 0),
  source text not null check (char_length(btrim(source)) between 10 and 500),
  effective_from date not null,
  typed_by uuid not null,
  created_at timestamptz not null default now()
);
create index idx_payroll_pt_slabs_state on payroll_pt_slabs (lower(btrim(state)), effective_from desc);

create table payroll_payee_flags (
  school_id uuid not null references schools(school_id),
  payee_id uuid not null,
  pf_applicable boolean not null default false,
  esi_applicable boolean not null default false,
  pt_applicable boolean not null default false,
  pt_state text check (pt_state is null or char_length(btrim(pt_state)) between 2 and 60),
  tds_minor bigint not null default 0 check (tds_minor between 0 and 100000000000),
  updated_by uuid not null,
  updated_at timestamptz not null default now(),
  primary key (school_id, payee_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id),
  foreign key (school_id, updated_by) references users(school_id, user_id),
  constraint payroll_payee_flags_pt_needs_state check (not pt_applicable or pt_state is not null)
);

create table payroll_runs (
  run_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  month date not null check (extract(day from month) = 1),
  state text not null default 'draft' check (state in ('draft', 'checked', 'approved', 'paid')),
  lop_basis text not null check (lop_basis in ('calendar_days', 'working_days')),
  -- tracked: staff presence was on for the month. not_tracked: it was off (or the month was before it began): no loss of
  -- pay is taken from attendance; the accountant may type the days of each person, with a reason.
  presence_mode text not null check (presence_mode in ('tracked', 'not_tracked')),
  tracking_from date,
  prepared_by uuid not null,
  checked_by uuid,
  checked_at timestamptz,
  approved_by uuid,
  approved_at timestamptz,
  paid_by uuid,
  paid_at timestamptz,
  paid_ref text check (paid_ref is null or char_length(btrim(paid_ref)) between 1 and 100),
  redrafts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, month),
  unique (school_id, run_id),
  foreign key (school_id, prepared_by) references users(school_id, user_id),
  foreign key (school_id, checked_by) references users(school_id, user_id),
  foreign key (school_id, approved_by) references users(school_id, user_id),
  foreign key (school_id, paid_by) references users(school_id, user_id),
  constraint payroll_runs_checked_has_checker check (state = 'draft' or checked_by is not null),
  constraint payroll_runs_approved_has_approver check (state in ('draft', 'checked') or (approved_by is not null and approved_at is not null)),
  constraint payroll_runs_paid_has_reference check (state <> 'paid' or (paid_ref is not null and paid_at is not null and paid_by is not null)),
  -- Maker-checker: the person who checks a month never approves it, whatever their role.
  constraint payroll_runs_not_the_same_person check (checked_by is null or approved_by is null or checked_by <> approved_by)
);

create table payroll_run_events (
  event_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  run_id uuid not null,
  action text not null check (action in ('drafted', 'recomputed', 'checked', 'redrafted', 'approved', 'paid')),
  actor_user_id uuid not null,
  actor_role text not null,
  note text check (note is null or char_length(note) <= 300),
  -- clock_timestamp, not now(): two steps in one request keep their order.
  at timestamptz not null default clock_timestamp(),
  foreign key (school_id, run_id) references payroll_runs(school_id, run_id),
  foreign key (school_id, actor_user_id) references users(school_id, user_id)
);
create index idx_payroll_run_events_run on payroll_run_events (school_id, run_id, at);

create table payroll_run_inputs (
  school_id uuid not null references schools(school_id),
  run_id uuid not null,
  payee_id uuid not null,
  lop_days integer not null check (lop_days between 0 and 31),
  reason text not null check (char_length(btrim(reason)) between 3 and 300),
  entered_by uuid not null,
  entered_at timestamptz not null default now(),
  primary key (run_id, payee_id),
  foreign key (school_id, run_id) references payroll_runs(school_id, run_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id),
  foreign key (school_id, entered_by) references users(school_id, user_id)
);

create table payroll_run_adjustments (
  adjustment_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  run_id uuid not null,
  payee_id uuid not null,
  head_name text not null check (char_length(btrim(head_name)) between 1 and 60),
  kind text not null check (kind in ('earning', 'deduction')),
  amount_minor bigint not null check (amount_minor between 1 and 100000000000),
  reason text not null check (char_length(btrim(reason)) between 3 and 300),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  foreign key (school_id, run_id) references payroll_runs(school_id, run_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id),
  foreign key (school_id, created_by) references users(school_id, user_id)
);
create index idx_payroll_run_adjustments_run on payroll_run_adjustments (school_id, run_id);

-- The people in a run: the name as it was when the month was drafted, and what the engine said about them.
create table payroll_run_payees (
  school_id uuid not null references schools(school_id),
  run_id uuid not null,
  payee_id uuid not null,
  payee_user_id uuid,
  display_name text not null,
  designation text,
  notes jsonb not null default '[]'::jsonb,
  primary key (run_id, payee_id),
  foreign key (school_id, run_id) references payroll_runs(school_id, run_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id)
);

create table payroll_run_lines (
  line_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  run_id uuid not null,
  payee_id uuid not null,
  payee_user_id uuid,
  head_name text not null check (char_length(btrim(head_name)) between 1 and 60),
  kind text not null check (kind in ('earning', 'deduction', 'employer')),
  source text not null check (source in ('salary', 'lop', 'pf', 'esi', 'pt', 'tds', 'arrears', 'adjustment')),
  amount_minor bigint not null check (amount_minor >= 0),
  lop_days integer check (lop_days is null or lop_days >= 0),
  basis_days integer check (basis_days is null or basis_days > 0),
  for_month date check (for_month is null or extract(day from for_month) = 1),
  note text check (note is null or char_length(note) <= 300),
  sort_order integer not null default 0,
  foreign key (school_id, run_id) references payroll_runs(school_id, run_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id)
);
create index idx_payroll_run_lines_run on payroll_run_lines (school_id, run_id, payee_id, sort_order);
create index idx_payroll_run_lines_own on payroll_run_lines (school_id, payee_user_id) where payee_user_id is not null;

create table payroll_bank_details (
  school_id uuid not null references schools(school_id),
  payee_id uuid not null,
  holder_name text not null check (char_length(btrim(holder_name)) between 1 and 120),
  ifsc text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  account_ciphertext text not null check (char_length(account_ciphertext) between 1 and 1000),
  account_iv text not null check (char_length(account_iv) = 16),
  account_tag text not null check (char_length(account_tag) = 24),
  account_last4 text not null check (char_length(account_last4) = 4),
  pan_ciphertext text check (pan_ciphertext is null or char_length(pan_ciphertext) between 1 and 1000),
  pan_iv text check (pan_iv is null or char_length(pan_iv) = 16),
  pan_tag text check (pan_tag is null or char_length(pan_tag) = 24),
  pan_last4 text check (pan_last4 is null or char_length(pan_last4) = 4),
  key_version integer not null check (key_version >= 1),
  saved_by uuid not null,
  saved_at timestamptz not null default now(),
  primary key (school_id, payee_id),
  foreign key (school_id, payee_id) references payroll_payees(school_id, payee_id),
  constraint payroll_bank_details_pan_whole check ((pan_ciphertext is null) = (pan_iv is null) and (pan_iv is null) = (pan_tag is null) and (pan_tag is null) = (pan_last4 is null))
);

-- The rules a check cannot hold: a run against what it was.
create function public.payroll_runs_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  me uuid := nullif(current_setting('app.current_user_id', true), '')::uuid;
  my_role text := current_setting('app.current_role', true);
begin
  if tg_op = 'DELETE' then
    raise exception 'a payroll run is never deleted' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    if new.state <> 'draft' then
      raise exception 'a payroll run starts as a draft' using errcode = 'check_violation';
    end if;
    return new;
  end if;
  if old.state = 'paid' then
    raise exception 'a paid month never changes; put a correction on next month' using errcode = 'check_violation';
  end if;
  if (new.school_id, new.run_id, new.month) is distinct from (old.school_id, old.run_id, old.month) then
    raise exception 'whose month it is is never changed' using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  if old.state = 'draft' and new.state = 'draft' then
    return new;
  elsif old.state = 'draft' and new.state = 'checked' then
    if coalesce(my_role, '') <> all (array['accountant', 'school_admin']) then
      raise exception 'a month is checked by the accountant or the school admin' using errcode = 'check_violation';
    end if;
    new.checked_by := me;
    new.checked_at := now();
  elsif old.state = 'checked' and new.state = 'draft' then
    if coalesce(my_role, '') <> all (array['accountant', 'principal', 'school_admin']) then
      raise exception 'not allowed' using errcode = 'check_violation';
    end if;
    new.checked_by := null;
    new.checked_at := null;
    new.redrafts := old.redrafts + 1;
  elsif old.state = 'checked' and new.state = 'approved' then
    if coalesce(my_role, '') <> all (array['principal', 'school_admin']) then
      raise exception 'a month is approved by the principal or the school admin' using errcode = 'check_violation';
    end if;
    if me is not distinct from old.checked_by then
      raise exception 'the person who checked a month does not approve it' using errcode = 'check_violation';
    end if;
    new.approved_by := me;
    new.approved_at := now();
  elsif old.state = 'approved' and new.state = 'paid' then
    if coalesce(my_role, '') <> all (array['accountant', 'school_admin']) then
      raise exception 'a month is marked paid by the accountant or the school admin' using errcode = 'check_violation';
    end if;
    new.paid_by := me;
    new.paid_at := now();
  else
    raise exception 'a payroll month does not move from % to %', old.state, new.state using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.payroll_runs_rules() from public;
create trigger payroll_runs_rules before insert or update or delete on payroll_runs for each row execute function public.payroll_runs_rules();

-- A run's lines, people, typed days and one-off lines change only while it is a draft; a paid run's never.
create function public.payroll_run_children_frozen() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  rid uuid := case when tg_op = 'DELETE' then old.run_id else new.run_id end;
  s text;
begin
  select state into s from payroll_runs where run_id = rid;
  if s is distinct from 'draft' then
    raise exception 'a month that is not a draft does not change' using errcode = 'check_violation';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function public.payroll_run_children_frozen() from public;
create trigger payroll_run_lines_frozen before insert or update or delete on payroll_run_lines for each row execute function public.payroll_run_children_frozen();
create trigger payroll_run_payees_frozen before insert or update or delete on payroll_run_payees for each row execute function public.payroll_run_children_frozen();
create trigger payroll_run_inputs_frozen before insert or update or delete on payroll_run_inputs for each row execute function public.payroll_run_children_frozen();
create trigger payroll_run_adjustments_frozen before insert or update or delete on payroll_run_adjustments for each row execute function public.payroll_run_children_frozen();

-- Grants. The platform role keeps NetCyberAI's own rows (statutory rules, professional tax tables) and the bank details,
-- and nothing of a school's people or months.
revoke all on payroll_settings, payroll_payees, payroll_salary_lines, payroll_statutory_rules, payroll_pt_slabs, payroll_payee_flags, payroll_runs, payroll_run_events,
  payroll_run_inputs, payroll_run_adjustments, payroll_run_payees, payroll_run_lines, payroll_bank_details from public, anon, authenticated, service_role, app_user, nca_super;
grant select, insert, update on payroll_settings, payroll_payees, payroll_payee_flags to app_user;
grant select, insert on payroll_salary_lines, payroll_pt_slabs, payroll_run_events to app_user;
grant select on payroll_statutory_rules to app_user;
grant select, insert, update on payroll_runs to app_user;
grant select, insert, update, delete on payroll_run_inputs to app_user;
grant select, insert, delete on payroll_run_adjustments, payroll_run_payees, payroll_run_lines to app_user;
-- NetCyberAI's own rows: typed in Control by the platform role; a school role never writes a rule without a school.
grant select, insert on payroll_statutory_rules, payroll_pt_slabs to nca_super;
grant select, insert, update on payroll_bank_details to nca_super;

alter table payroll_settings enable row level security;
alter table payroll_settings force row level security;
alter table payroll_payees enable row level security;
alter table payroll_payees force row level security;
alter table payroll_salary_lines enable row level security;
alter table payroll_salary_lines force row level security;
alter table payroll_statutory_rules enable row level security;
alter table payroll_statutory_rules force row level security;
alter table payroll_pt_slabs enable row level security;
alter table payroll_pt_slabs force row level security;
alter table payroll_payee_flags enable row level security;
alter table payroll_payee_flags force row level security;
alter table payroll_runs enable row level security;
alter table payroll_runs force row level security;
alter table payroll_run_events enable row level security;
alter table payroll_run_events force row level security;
alter table payroll_run_inputs enable row level security;
alter table payroll_run_inputs force row level security;
alter table payroll_run_adjustments enable row level security;
alter table payroll_run_adjustments force row level security;
alter table payroll_run_payees enable row level security;
alter table payroll_run_payees force row level security;
alter table payroll_run_lines enable row level security;
alter table payroll_run_lines force row level security;
alter table payroll_bank_details enable row level security;
alter table payroll_bank_details force row level security;

-- Tenant isolation (permissive), narrowed by the restrictive role policies below.
create policy payroll_settings_tenant_isolation on payroll_settings using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_payees_tenant_isolation on payroll_payees using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_salary_lines_tenant_isolation on payroll_salary_lines using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_pt_slabs_tenant_isolation on payroll_pt_slabs using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_payee_flags_tenant_isolation on payroll_payee_flags using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_runs_tenant_isolation on payroll_runs using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_run_events_tenant_isolation on payroll_run_events using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_run_inputs_tenant_isolation on payroll_run_inputs using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_run_adjustments_tenant_isolation on payroll_run_adjustments using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_run_payees_tenant_isolation on payroll_run_payees using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_run_lines_tenant_isolation on payroll_run_lines using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy payroll_bank_details_tenant_isolation on payroll_bank_details using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
-- The platform's own rows (no school): read by the payroll office of any school, written only by the platform role.
create policy payroll_statutory_rules_office_read on payroll_statutory_rules for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_pt_slabs_platform_read on payroll_pt_slabs for select
  using (school_id is null and current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));

-- Bank details: no policy for any school role, and no grant (as payment_credentials).
create policy payroll_bank_details_nobody on payroll_bank_details as restrictive for all using (false);

-- The payroll office, one policy a command (a restrictive "for all" would also narrow a read).
create policy payroll_settings_office on payroll_settings as restrictive for all
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']))
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));

-- Payees: the office reads all; a person reads their own row (the payslip needs the name).
create policy payroll_payees_read on payroll_payees as restrictive for select using (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  or current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
);
create policy payroll_payees_insert on payroll_payees as restrictive for insert
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_payees_update on payroll_payees as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']))
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));

-- Salary heads and flags: the office only. A person's own salary structure is not theirs to read here: their payslip is.
create policy payroll_salary_lines_read on payroll_salary_lines as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_salary_lines_insert on payroll_salary_lines as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and created_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);
create policy payroll_payee_flags_read on payroll_payee_flags as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_payee_flags_insert on payroll_payee_flags as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and updated_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);
create policy payroll_payee_flags_update on payroll_payee_flags as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']))
  with check (
    current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
    and updated_by = nullif(current_setting('app.current_user_id', true), '')::uuid
  );
create policy payroll_pt_slabs_office_read on payroll_pt_slabs as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_pt_slabs_office_insert on payroll_pt_slabs as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and school_id is not null
  and typed_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);

-- Runs: the office reads all; a person sees that a month they are paid in is approved or paid (no money is on this row).
create policy payroll_runs_read on payroll_runs as restrictive for select using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  or (
    state in ('approved', 'paid')
    and exists (select 1 from payroll_payees p where p.school_id = payroll_runs.school_id and p.user_id = nullif(current_setting('app.current_user_id', true), '')::uuid)
  )
);
create policy payroll_runs_insert on payroll_runs as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and prepared_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);
create policy payroll_runs_update on payroll_runs as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']))
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));

create policy payroll_run_events_read on payroll_run_events as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_run_events_insert on payroll_run_events as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and actor_user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
);

-- A run's parts: written only by the office and only while the run is a draft; read by the office, and a person's own
-- once the month is approved.
create policy payroll_run_inputs_read on payroll_run_inputs as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_run_inputs_insert on payroll_run_inputs as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and entered_by = nullif(current_setting('app.current_user_id', true), '')::uuid
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_inputs.school_id and r.run_id = payroll_run_inputs.run_id and r.state = 'draft')
);
create policy payroll_run_inputs_update on payroll_run_inputs as restrictive for update
  using (
    current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
    and exists (select 1 from payroll_runs r where r.school_id = payroll_run_inputs.school_id and r.run_id = payroll_run_inputs.run_id and r.state = 'draft')
  )
  with check (entered_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
create policy payroll_run_inputs_delete on payroll_run_inputs as restrictive for delete using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_inputs.school_id and r.run_id = payroll_run_inputs.run_id and r.state = 'draft')
);
create policy payroll_run_adjustments_read on payroll_run_adjustments as restrictive for select
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant']));
create policy payroll_run_adjustments_insert on payroll_run_adjustments as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and created_by = nullif(current_setting('app.current_user_id', true), '')::uuid
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_adjustments.school_id and r.run_id = payroll_run_adjustments.run_id and r.state = 'draft')
);
create policy payroll_run_adjustments_delete on payroll_run_adjustments as restrictive for delete using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_adjustments.school_id and r.run_id = payroll_run_adjustments.run_id and r.state = 'draft')
);
create policy payroll_run_payees_read on payroll_run_payees as restrictive for select using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  or (
    payee_user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
    and exists (select 1 from payroll_runs r where r.school_id = payroll_run_payees.school_id and r.run_id = payroll_run_payees.run_id and r.state in ('approved', 'paid'))
  )
);
create policy payroll_run_payees_insert on payroll_run_payees as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_payees.school_id and r.run_id = payroll_run_payees.run_id and r.state = 'draft')
);
create policy payroll_run_payees_delete on payroll_run_payees as restrictive for delete using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_payees.school_id and r.run_id = payroll_run_payees.run_id and r.state = 'draft')
);
create policy payroll_run_lines_read on payroll_run_lines as restrictive for select using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  or (
    payee_user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
    and kind <> 'employer'
    and exists (select 1 from payroll_runs r where r.school_id = payroll_run_lines.school_id and r.run_id = payroll_run_lines.run_id and r.state in ('approved', 'paid'))
  )
);
create policy payroll_run_lines_insert on payroll_run_lines as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_lines.school_id and r.run_id = payroll_run_lines.run_id and r.state = 'draft')
);
create policy payroll_run_lines_delete on payroll_run_lines as restrictive for delete using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
  and exists (select 1 from payroll_runs r where r.school_id = payroll_run_lines.school_id and r.run_id = payroll_run_lines.run_id and r.state = 'draft')
);

-- A parent session never reads or writes payroll (test/families/parent-session.test.ts holds one of these on every table).
create policy payroll_settings_no_parent on public.payroll_settings as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_payees_no_parent on public.payroll_payees as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_salary_lines_no_parent on public.payroll_salary_lines as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_statutory_rules_no_parent on public.payroll_statutory_rules as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_pt_slabs_no_parent on public.payroll_pt_slabs as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_payee_flags_no_parent on public.payroll_payee_flags as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_runs_no_parent on public.payroll_runs as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_run_events_no_parent on public.payroll_run_events as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_run_inputs_no_parent on public.payroll_run_inputs as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_run_adjustments_no_parent on public.payroll_run_adjustments as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_run_payees_no_parent on public.payroll_run_payees as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_run_lines_no_parent on public.payroll_run_lines as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy payroll_bank_details_no_parent on public.payroll_bank_details as restrictive for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

-- The audit rows of payroll follow the office: the office, or the person who acted.
create policy audit_payroll_rows_office_or_actor on audit_log as restrictive for select
  using (
    event_action not like 'payroll.%'
    or current_setting('app.current_role', true) in ('principal', 'school_admin', 'accountant')
    or actor_user_id = (nullif(current_setting('app.current_user_id', true), ''))::uuid
  );
