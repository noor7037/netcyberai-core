-- C571: Digital Twin v1 (docs/17 row 31, docs/29 section 3). A what-if on the school's OWN history, as a range with
-- every assumption written down, never a promise and never a number the school did not make.
--
-- twin_runs: one row for each question a person asked. It keeps the question (inputs), the assumptions the answer
-- rests on, the answer (result: low, high, basis, and "not enough data" when the school's history is too short), and
-- the data window, the dates of the records the answer was worked out from. APPEND-ONLY: a later question is a new
-- row; nothing is updated or deleted by the app.
--
-- Who: the principal and the school admin, read and write, in their own name. Nobody else: not a teacher, not the
-- accountant, not the platform role. Nothing here is sent to anyone and no language model is called.

create table twin_runs (
  run_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  kind text not null check (kind in ('fee_change', 'hiring', 'attendance_target')),
  inputs jsonb not null check (jsonb_typeof(inputs) = 'object'),
  assumptions jsonb not null check (jsonb_typeof(assumptions) = 'array'),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  -- The dates the answer rests on: { from, to } (ISO dates), and what else it counted.
  data_window jsonb not null check (jsonb_typeof(data_window) = 'object' and data_window ? 'from' and data_window ? 'to'),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  constraint twin_runs_school_run_key unique (school_id, run_id),
  foreign key (school_id, created_by) references users(school_id, user_id)
);
create index idx_twin_runs_school_recent on twin_runs (school_id, created_at desc);

revoke all on twin_runs from public, anon, authenticated, service_role;
revoke all on twin_runs from app_user, nca_super;
grant select, insert on twin_runs to app_user;
revoke update, delete on twin_runs from app_user, anon, authenticated, nca_super;

alter table twin_runs enable row level security;
alter table twin_runs force row level security;
create policy twin_runs_tenant_isolation on twin_runs using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy twin_runs_office on twin_runs as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy twin_runs_as_self on twin_runs as restrictive for insert with check (
  created_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);

-- The module is on for every school there is, last.
insert into school_module_entitlements (school_id, module_id, enabled, source)
select s.school_id, 'twin', true, 'plan' from schools s
on conflict (school_id, module_id) do nothing;

-- No parent session reaches these tables (C230-D).
create policy twin_runs_no_parent on public.twin_runs as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
