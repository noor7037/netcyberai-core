-- C572: staff presence at the school (FEAT-TCH-01). A member of staff checks in and out from the phone at the
-- school; the server measures the distance to the school's pinned point. Student attendance is not touched.
--
--   - staff_presence_config: one row a school. OFF until the principal has pinned the school's point and turned it
--     on (a check: no switch without a point). The point is the SCHOOL'S, never a person's. radius_m 20..1000, 100
--     by default. login_gate (off by default) asks a person's sign-in to come from inside the radius.
--     tracking_from is the first day the school was tracked; closed_through is the last day the nightly job closed.
--   - staff_presence_days: one row a school, person and day: present, late, absent or on_leave, with the first
--     check-in and last check-out. This is the table payroll reads, and nothing else of this slice.
--     source: self (the person's own tap), office (a correction with a reason), leave (approved leave, written by the
--     nightly job) or system (absent, written by the nightly job for a working day with no mark and no leave).
--   - staff_presence_events: every check-in, check-out, sign-in and sign-out TRY, as pass or fail, with the distance,
--     the device's reported accuracy and whether it was inside. NEVER the person's coordinates. Append-only.
--   - staff_presence_consents: the notice a person accepts before the first check-in (consent_ledger is the
--     students' and stays so). Append-only; the latest row decides.
--   - staff_presence_overrides: the principal or school admin lets a named person sign in or check in off the site
--     for a stated window, with a reason. Append-only, at most 72 hours.
--
-- Who reads: a person, their own rows; the principal and school admin, every row; the accountant, the days (payroll).
-- Who writes: the person, their own check-in and check-out only; the office, a correction in its own name with a
-- reason; the nightly job (app.current_job = staff_presence.close_day), absent and on_leave rows only.
-- The nightly job never marks a day the school does not work (the working-days setting, its holidays).

create table staff_presence_config (
  school_id uuid primary key references schools(school_id),
  enabled boolean not null default false,
  login_gate boolean not null default false,
  point_lat double precision,
  point_lng double precision,
  radius_m integer not null default 100,
  tracking_from date,
  closed_through date,
  pinned_by uuid,
  pinned_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key (school_id, pinned_by) references users(school_id, user_id),
  constraint staff_presence_config_radius check (radius_m between 20 and 1000),
  constraint staff_presence_config_point check ((point_lat is null) = (point_lng is null) and (point_lat is null or (point_lat between -90 and 90 and point_lng between -180 and 180))),
  constraint staff_presence_config_needs_point check (not enabled or point_lat is not null),
  constraint staff_presence_config_gate_needs_on check (not login_gate or enabled)
);

create table staff_presence_days (
  school_id uuid not null references schools(school_id),
  user_id uuid not null,
  on_date date not null,
  status text not null check (status in ('present', 'late', 'absent', 'on_leave')),
  first_in_at timestamptz,
  last_out_at timestamptz,
  source text not null check (source in ('self', 'office', 'leave', 'system')),
  reason text check (reason is null or char_length(btrim(reason)) between 1 and 300),
  corrected_by uuid,
  updated_at timestamptz not null default now(),
  primary key (school_id, user_id, on_date),
  foreign key (school_id, user_id) references users(school_id, user_id),
  foreign key (school_id, corrected_by) references users(school_id, user_id),
  constraint staff_presence_days_office_says_why check (source <> 'office' or (reason is not null and corrected_by is not null)),
  constraint staff_presence_days_out_after_in check (last_out_at is null or (first_in_at is not null and last_out_at >= first_in_at))
);
create index idx_staff_presence_days_date on staff_presence_days (school_id, on_date);

create table staff_presence_events (
  event_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  user_id uuid not null,
  kind text not null check (kind in ('in', 'out', 'login', 'logout')),
  outcome text not null check (outcome in ('pass', 'fail')),
  inside boolean not null,
  distance_m integer not null check (distance_m >= 0),
  accuracy_m integer not null check (accuracy_m >= 0),
  reason text check (reason in ('outside', 'accuracy', 'spoofed')),
  overridden_by uuid,
  on_date date not null,
  at timestamptz not null default now(),
  foreign key (school_id, user_id) references users(school_id, user_id),
  foreign key (school_id, overridden_by) references users(school_id, user_id),
  -- A pass has no reason; a fail has one. An override only ever lets a try pass.
  constraint staff_presence_events_reason check ((outcome = 'pass') = (reason is null)),
  constraint staff_presence_events_override check (overridden_by is null or outcome = 'pass')
);
create index idx_staff_presence_events_person on staff_presence_events (school_id, user_id, on_date);

create table staff_presence_consents (
  consent_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  user_id uuid not null,
  notice_version integer not null check (notice_version >= 1),
  granted boolean not null,
  created_at timestamptz not null default now(),
  foreign key (school_id, user_id) references users(school_id, user_id)
);
create index idx_staff_presence_consents_person on staff_presence_consents (school_id, user_id, created_at desc);

create table staff_presence_overrides (
  override_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  user_id uuid not null,
  valid_from timestamptz not null default now(),
  valid_until timestamptz not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 300),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  foreign key (school_id, user_id) references users(school_id, user_id),
  foreign key (school_id, created_by) references users(school_id, user_id),
  constraint staff_presence_overrides_window check (valid_until > valid_from and valid_until - valid_from <= interval '72 hours'),
  constraint staff_presence_overrides_not_own check (created_by <> user_id)
);
create index idx_staff_presence_overrides_person on staff_presence_overrides (school_id, user_id, valid_until desc);

-- The rules a check cannot hold: a row against what it was.
create function public.staff_presence_days_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    if (new.school_id, new.user_id, new.on_date) is distinct from (old.school_id, old.user_id, old.on_date) then
      raise exception 'whose day it is is never changed' using errcode = 'check_violation';
    end if;
    -- The person's own check-out: only the time of leaving is written, once, on a day they checked in.
    if old.source = 'self' and new.source = 'self'
       and (new.status, new.first_in_at, new.reason, new.corrected_by) is distinct from (old.status, old.first_in_at, old.reason, old.corrected_by) then
      raise exception 'a day the person marked is changed by the office, with a reason' using errcode = 'check_violation';
    end if;
    if old.source = 'self' and new.source = 'self' and old.last_out_at is not null and new.last_out_at is distinct from old.last_out_at then
      raise exception 'a check-out is recorded once' using errcode = 'check_violation';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.staff_presence_days_rules() from public;
create trigger staff_presence_days_rules before insert or update on staff_presence_days for each row execute function public.staff_presence_days_rules();

-- Grants. The platform role keeps the school's own row (Control edits the point) and nothing of a person's.
revoke all on staff_presence_config, staff_presence_days, staff_presence_events, staff_presence_consents, staff_presence_overrides from public, anon, authenticated, service_role;
revoke all on staff_presence_days, staff_presence_events, staff_presence_consents, staff_presence_overrides from app_user, nca_super;
revoke all on staff_presence_config from app_user;
grant select, insert, update on staff_presence_config to app_user;
-- Control edits a school's point, radius and switch (the platform role, which row level security does not narrow).
grant select, insert, update on staff_presence_config to nca_super;
grant select, insert, update on staff_presence_days to app_user;
grant select, insert on staff_presence_events, staff_presence_consents, staff_presence_overrides to app_user;
revoke update, delete on staff_presence_events, staff_presence_consents, staff_presence_overrides from app_user, anon, authenticated, nca_super;

alter table staff_presence_config enable row level security;
alter table staff_presence_config force row level security;
alter table staff_presence_days enable row level security;
alter table staff_presence_days force row level security;
alter table staff_presence_events enable row level security;
alter table staff_presence_events force row level security;
alter table staff_presence_consents enable row level security;
alter table staff_presence_consents force row level security;
alter table staff_presence_overrides enable row level security;
alter table staff_presence_overrides force row level security;

create policy staff_presence_config_tenant_isolation on staff_presence_config using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy staff_presence_days_tenant_isolation on staff_presence_days using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy staff_presence_events_tenant_isolation on staff_presence_events using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy staff_presence_consents_tenant_isolation on staff_presence_consents using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy staff_presence_overrides_tenant_isolation on staff_presence_overrides using (school_id = (current_setting('app.current_tenant_id', true))::uuid);

-- The school's own settings: every role of the school reads them; the office changes them (and the nightly job moves
-- closed_through, which it does as the school's office sees it).
create policy staff_presence_config_office_insert on staff_presence_config as restrictive for insert
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin']));
create policy staff_presence_config_office_update on staff_presence_config as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin']))
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin']));

-- Days.
create policy staff_presence_days_read on staff_presence_days as restrictive for select using (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  or current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'accountant'])
);
create policy staff_presence_days_insert on staff_presence_days as restrictive for insert with check (
  (user_id = nullif(current_setting('app.current_user_id', true), '')::uuid and source = 'self' and status in ('present', 'late'))
  or (current_setting('app.current_role', true) = any (array['principal', 'school_admin']) and source = 'office' and corrected_by = nullif(current_setting('app.current_user_id', true), '')::uuid)
  or (current_setting('app.current_job', true) = 'staff_presence.close_day' and source in ('system', 'leave') and status in ('absent', 'on_leave'))
);
create policy staff_presence_days_update on staff_presence_days as restrictive for update
  using (
    user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
    or current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
  )
  with check (
    (user_id = nullif(current_setting('app.current_user_id', true), '')::uuid and source = 'self' and status in ('present', 'late'))
    or (current_setting('app.current_role', true) = any (array['principal', 'school_admin']) and source = 'office' and corrected_by = nullif(current_setting('app.current_user_id', true), '')::uuid)
  );

-- Events: read by the person and the office; written by the person, in their own name.
create policy staff_presence_events_read on staff_presence_events as restrictive for select using (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  or current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy staff_presence_events_as_self on staff_presence_events as restrictive for insert with check (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  and (
    overridden_by is null
    or exists (
      select 1 from staff_presence_overrides o
       where o.school_id = staff_presence_events.school_id and o.user_id = staff_presence_events.user_id and o.created_by = staff_presence_events.overridden_by
         and now() between o.valid_from and o.valid_until
    )
  )
);

-- Consents: read by the person and the office; given by the person, for themself.
create policy staff_presence_consents_read on staff_presence_consents as restrictive for select using (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  or current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy staff_presence_consents_as_self on staff_presence_consents as restrictive for insert with check (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
);

-- Overrides: read by the person and the office; made by the office, in its own name, for someone else.
create policy staff_presence_overrides_read on staff_presence_overrides as restrictive for select using (
  user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  or current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy staff_presence_overrides_by_office on staff_presence_overrides as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
  and created_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);

-- The audit rows of staff presence follow the days: the office, or the person who acted.
create policy audit_presence_rows_own_or_office on audit_log as restrictive for select
  using (
    event_action not like 'staff_presence.%'
    or current_setting('app.current_role', true) in ('principal', 'school_admin')
    or actor_user_id = (nullif(current_setting('app.current_user_id', true), ''))::uuid
  );

-- The nightly close of the day: one job a school with staff presence on, queued only once the deployed runner has said
-- it handles the job type (as the school checks do, c210_schedules). The job asks again when it runs.
create function public.staff_presence_close_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, school_id, max_attempts)
  select 'staff_presence.close_day', jsonb_build_object('date', t.d::text), 'staff_presence.close_day:' || s.school_id::text || ':' || t.d::text, s.school_id, 5
    from (select (now() at time zone 'Asia/Kolkata')::date as d) t
    cross join schools s
    join staff_presence_config c on c.school_id = s.school_id and c.enabled
    join school_module_entitlements m on m.school_id = s.school_id and m.module_id = 'staff' and m.enabled
    left join school_entitlements e on e.school_id = s.school_id
   where (coalesce(e.access_mode, 'full') = 'full' or (e.access_mode = 'grace' and (e.grace_ends_at is null or e.grace_ends_at > now())))
     and exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'staff_presence.close_day')
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.staff_presence_close_enqueue() from public, anon, authenticated, service_role;

-- 18:55 UTC is 00:25 in India, after the early-warning check. Where there is no scheduler (the test harness), nothing is scheduled.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('staff-presence-close', '55 18 * * *', 'select public.staff_presence_close_enqueue()');
  end if;
end $$;

-- No parent session reaches these tables (C230-D).
create policy staff_presence_config_no_parent on public.staff_presence_config as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy staff_presence_days_no_parent on public.staff_presence_days as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy staff_presence_events_no_parent on public.staff_presence_events as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy staff_presence_consents_no_parent on public.staff_presence_consents as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy staff_presence_overrides_no_parent on public.staff_presence_overrides as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
