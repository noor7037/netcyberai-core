-- C570: Automation OS v1. Prebuilt rules only, switched on by the school; every run kept; nothing is sent to a parent
-- unless the principal approves it, and then only the send-gate sends.
--
-- 1. automation_rules: one row a school and prebuilt rule (a key the app knows; a free-form builder comes later). A
--    rule is OFF until the principal or the school admin switches it on. Its settings are a small object the rule reads.
-- 2. automation_runs: one row each time a rule ran for a school on a day: done (it made something), nothing (it ran and
--    found nothing to do) or failed. APPEND-ONLY. A rule runs once a day: a second run the same day writes nothing (a
--    unique index on the day, for any run that did not fail).
-- 3. automation_cards: a thing a person should do, for one student, for the class teacher ("call or check on the child").
--    One OPEN card a rule and student (a unique index): a rule that still finds the student the next night keeps the
--    one card. The nightly job closes a card when the rule no longer finds the student.
-- 4. automation_drafts: a message to a family, written by a rule, that WAITS. Nothing is sent from here: the principal
--    approves or rejects it, and only then does the app hand it to the WhatsApp send-gate (consent, STOP, quiet hours,
--    the pilot rule and the budget all still apply). A decided draft never changes again.
--
-- Who reads: the principal and the school admin read all four tables; a teacher reads only the cards that are theirs
-- (for_user_id is their own account), nothing else; no other role and no parent reads any of them. Who writes: the
-- principal and the school admin switch a rule on or off (in their own name); the nightly job (the school job
-- 'automation.nightly', the principal's role with no person) writes runs, cards and drafts, and closes cards; only the
-- principal decides a draft, in their own name. The platform role holds no right on any of them.

create table automation_rules (
  rule_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  key text not null check (key in ('absent_3_days')),
  enabled boolean not null default false,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique (school_id, key),
  foreign key (school_id, updated_by) references users(school_id, user_id)
);

create table automation_runs (
  run_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  rule_key text not null check (rule_key in ('absent_3_days')),
  -- The day in India the run was for.
  run_date date not null,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  outcome text not null check (outcome in ('done', 'nothing', 'failed')),
  counts jsonb not null default '{}'::jsonb check (jsonb_typeof(counts) = 'object'),
  error text check (error is null or char_length(error) <= 300),
  check (finished_at >= started_at),
  check ((outcome = 'failed') = (error is not null))
);
-- One run a rule, school and day, unless it failed (a failed run is kept and the rule may run again).
create unique index automation_runs_one_a_day on automation_runs (school_id, rule_key, run_date) where outcome <> 'failed';
create index idx_automation_runs_school on automation_runs (school_id, started_at desc);

create table automation_cards (
  card_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  rule_key text not null check (rule_key in ('absent_3_days')),
  student_id uuid not null,
  class_id uuid not null,
  -- The class teacher the card is for; null when the class has none (the office still reads it).
  for_user_id uuid,
  -- A code the screens say in words ('absent_streak'), and what it rests on (the days).
  reason text not null check (reason in ('absent_streak')),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'object'),
  state text not null default 'open' check (state in ('open', 'done', 'dismissed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((state = 'open') = (closed_at is null)),
  foreign key (school_id, student_id) references students(school_id, student_id),
  foreign key (school_id, class_id) references classes(school_id, class_id),
  foreign key (school_id, for_user_id) references users(school_id, user_id)
);
create unique index automation_cards_one_open on automation_cards (school_id, rule_key, student_id) where state = 'open';
create index idx_automation_cards_teacher on automation_cards (school_id, for_user_id) where state = 'open';

create table automation_drafts (
  draft_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  rule_key text not null check (rule_key in ('absent_3_days')),
  student_id uuid not null,
  class_id uuid not null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  -- waiting: nobody has decided. approved: the principal approved it and the gate held every message back (the reason
  -- is in result). sent: the principal approved it and the gate queued at least one message. rejected: the principal said no.
  state text not null default 'waiting' check (state in ('waiting', 'approved', 'rejected', 'sent')),
  decided_by uuid,
  decided_at timestamptz,
  -- What the gate said: how many messages it queued and held, and each reason it gave. Never a phone number.
  result jsonb check (result is null or jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default now(),
  check ((state = 'waiting') = (decided_by is null) and (state = 'waiting') = (decided_at is null)),
  foreign key (school_id, student_id) references students(school_id, student_id),
  foreign key (school_id, class_id) references classes(school_id, class_id),
  foreign key (school_id, decided_by) references users(school_id, user_id)
);
create unique index automation_drafts_one_waiting on automation_drafts (school_id, rule_key, student_id) where state = 'waiting';
create index idx_automation_drafts_student on automation_drafts (school_id, rule_key, student_id, created_at desc);

-- A decided draft never changes, and its words never do.
create function public.automation_drafts_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if old.state <> 'waiting' then
    raise exception 'a decided draft stays as it is' using errcode = 'check_violation';
  end if;
  if (new.draft_id, new.school_id, new.rule_key, new.student_id, new.class_id, new.body, new.created_at)
     is distinct from (old.draft_id, old.school_id, old.rule_key, old.student_id, old.class_id, old.body, old.created_at) then
    raise exception 'a draft''s words and whose it is never change' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.automation_drafts_rules() from public, anon, authenticated, service_role;
create trigger automation_drafts_rules before update on automation_drafts for each row execute function public.automation_drafts_rules();

revoke all on automation_rules, automation_runs, automation_cards, automation_drafts from public, anon, authenticated, service_role;
revoke all on automation_rules, automation_runs, automation_cards, automation_drafts from app_user, nca_super;
grant select, insert on automation_rules to app_user;
grant update (enabled, settings, updated_by, updated_at) on automation_rules to app_user;
grant select, insert on automation_runs to app_user;
revoke update, delete on automation_runs from app_user, anon, authenticated, nca_super;
grant select, insert on automation_cards to app_user;
grant update (state, closed_at) on automation_cards to app_user;
grant select, insert on automation_drafts to app_user;
grant update (state, decided_by, decided_at, result) on automation_drafts to app_user;

alter table automation_rules enable row level security;
alter table automation_rules force row level security;
alter table automation_runs enable row level security;
alter table automation_runs force row level security;
alter table automation_cards enable row level security;
alter table automation_cards force row level security;
alter table automation_drafts enable row level security;
alter table automation_drafts force row level security;
create policy automation_rules_tenant_isolation on automation_rules using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy automation_runs_tenant_isolation on automation_runs using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy automation_cards_tenant_isolation on automation_cards using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy automation_drafts_tenant_isolation on automation_drafts using (school_id = (current_setting('app.current_tenant_id', true))::uuid);

-- Rules: read by the principal and the school admin; switched on or off by them, in their own name.
create policy automation_rules_office on automation_rules as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy automation_rules_set_as_self on automation_rules as restrictive for insert with check (
  updated_by = nullif(current_setting('app.current_user_id', true), '')::uuid
);
create policy automation_rules_changed_as_self on automation_rules as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin']))
  with check (updated_by = nullif(current_setting('app.current_user_id', true), '')::uuid);

-- Runs: read by the principal and the school admin; written only by the nightly job, inside its own transaction.
create policy automation_runs_office on automation_runs as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy automation_runs_written_by_job on automation_runs as restrictive for insert with check (
  current_setting('app.current_job', true) = 'automation.nightly'
);

-- Cards: read by the office, and by a teacher for their own cards only; made and closed only by the nightly job.
create policy automation_cards_readers on automation_cards as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
  or (
    current_setting('app.current_role', true) = 'teacher'
    and for_user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
  )
);
create policy automation_cards_made_by_job on automation_cards as restrictive for insert with check (
  current_setting('app.current_job', true) = 'automation.nightly'
);
create policy automation_cards_closed_by_job on automation_cards as restrictive for update
  using (current_setting('app.current_job', true) = 'automation.nightly')
  with check (current_setting('app.current_job', true) = 'automation.nightly');

-- Drafts: read by the principal and the school admin; written by the nightly job; decided only by the principal, in
-- their own name.
create policy automation_drafts_office on automation_drafts as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy automation_drafts_written_by_job on automation_drafts as restrictive for insert with check (
  current_setting('app.current_job', true) = 'automation.nightly'
);
create policy automation_drafts_decided_by_principal on automation_drafts as restrictive for update
  using (current_setting('app.current_role', true) = 'principal' and nullif(current_setting('app.current_user_id', true), '') is not null)
  with check (
    current_setting('app.current_role', true) = 'principal'
    and decided_by = nullif(current_setting('app.current_user_id', true), '')::uuid
  );

-- The audit rows of Automation ('automation.%') are read by the principal and the school admin, or the person who acted.
create policy audit_automation_rows_office_or_actor on audit_log as restrictive for select
  using (
    event_action not like 'automation.%'
    or current_setting('app.current_role', true) in ('principal', 'school_admin')
    or actor_user_id = (nullif(current_setting('app.current_user_id', true), ''))::uuid
  );

-- The nightly run, one job a school whose Automation OS module is on and whose records can be changed, tonight (India's
-- date), only when the deployed runner has said it handles the type (platform_settings 'jobs.handlers', as for
-- early_warning_nightly_enqueue). The job asks again when it runs, and runs only the rules the school switched on.
create function public.automation_nightly_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, school_id, max_attempts)
  select 'automation.nightly', jsonb_build_object('date', t.d::text), 'automation.nightly:' || s.school_id::text || ':' || t.d::text, s.school_id, 5
    from (select (now() at time zone 'Asia/Kolkata')::date as d) t
    cross join schools s
    join school_module_entitlements m on m.school_id = s.school_id and m.module_id = 'automation' and m.enabled
    left join school_entitlements e on e.school_id = s.school_id
   where (coalesce(e.access_mode, 'full') = 'full' or (e.access_mode = 'grace' and (e.grace_ends_at is null or e.grace_ends_at > now())))
     and exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'automation.nightly')
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.automation_nightly_enqueue() from public, anon, authenticated, service_role;

-- 19:10 UTC is 00:40 in India, after the early warning check at 00:20 (the family notice reads the same attendance).
-- cron.schedule upserts by name. Where there is no scheduler (the test harness), nothing is scheduled.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('automation-nightly', '10 19 * * *', 'select public.automation_nightly_enqueue()');
  end if;
end $$;

-- No parent session reaches these tables (C230-D).
create policy automation_rules_no_parent on public.automation_rules as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy automation_runs_no_parent on public.automation_runs as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy automation_cards_no_parent on public.automation_cards as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy automation_drafts_no_parent on public.automation_drafts as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
