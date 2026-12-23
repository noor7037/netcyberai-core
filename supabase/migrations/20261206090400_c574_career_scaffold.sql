-- C574: Career Graph scaffold. Ships DARK: every route answers 409 blocked_pending_decision while the platform
-- setting career.enabled is false (seeded false). Nothing here looks at a child until the founder switches it on,
-- after the school's framework and the legal check are done (docs/17 row 30, docs/28 section 6).
--
-- 1. The kill switch: career_enabled(), readable by the app role without any right on platform_settings.
-- 2. Platform content (no school_id; read by school roles, written only by the platform role): career_frameworks,
--    career_clusters, career_stream_rules. Empty: the product never invents clusters. A school role reads a
--    framework only when it is 'adopted', and its clusters and rules with it.
-- 3. Per-student tables (school_id, tenant RLS): career_interest_responses (no write route yet),
--    career_counsellor_notes (APPEND-ONLY), career_suggestions (made only by a rule; seen by anyone but the office
--    only after a person approved it).
-- Who reads: the principal and the school admin, everything of the school; a teacher, only an APPROVED suggestion of
-- a child in their own classes now. Nobody else. The audit rows 'career.%' follow the two office roles or the actor.

-- 1. The kill switch.
insert into platform_settings (key, value) values ('career.enabled', 'false'::jsonb)
on conflict (key) do nothing;

create function public.career_enabled() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select p.value = 'true'::jsonb from platform_settings p where p.key = 'career.enabled'), false)
$$;
revoke all on function public.career_enabled() from public, anon, authenticated, service_role;
grant execute on function public.career_enabled() to app_user;

-- 2. Platform content.
create table career_frameworks (
  framework_id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  source_url text not null check (source_url ~ '^https://'),
  read_on date not null, -- the day the source was read
  status text not null default 'draft' check (status in ('draft', 'adopted')),
  created_at timestamptz not null default now()
);
create table career_clusters (
  cluster_id uuid primary key default gen_random_uuid(),
  framework_id uuid not null references career_frameworks(framework_id),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  source_ref text not null check (char_length(btrim(source_ref)) between 1 and 500),
  unique (framework_id, cluster_id)
);
create table career_stream_rules (
  rule_id uuid primary key default gen_random_uuid(),
  framework_id uuid not null references career_frameworks(framework_id),
  from_class integer not null check (from_class between 9 and 12),
  rule jsonb not null check (jsonb_typeof(rule) = 'object')
);
create index idx_career_clusters_framework on career_clusters (framework_id);
create index idx_career_stream_rules_framework on career_stream_rules (framework_id);

-- 3. Per-student tables.
create table career_interest_responses (
  response_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  student_id uuid not null,
  collected_from text not null check (collected_from in ('child', 'guardian', 'staff')),
  interests text[] not null check (cardinality(interests) between 1 and 20),
  consent_ref text not null check (char_length(btrim(consent_ref)) >= 1),
  created_at timestamptz not null default now(),
  foreign key (school_id, student_id) references students(school_id, student_id)
);
create table career_counsellor_notes (
  note_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  student_id uuid not null,
  author_user_id uuid not null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key (school_id, student_id) references students(school_id, student_id),
  foreign key (school_id, author_user_id) references users(school_id, user_id)
);
create table career_suggestions (
  suggestion_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  student_id uuid not null,
  framework_id uuid not null,
  cluster_id uuid not null,
  rule_version integer not null check (rule_version >= 1),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'array'),
  state text not null default 'draft' check (state in ('draft', 'approved', 'rejected')),
  decided_by uuid,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  unique (school_id, suggestion_id),
  foreign key (school_id, student_id) references students(school_id, student_id),
  foreign key (framework_id, cluster_id) references career_clusters(framework_id, cluster_id),
  foreign key (school_id, decided_by) references users(school_id, user_id),
  -- A decision is a person's, with a reason; a draft has none.
  constraint career_suggestions_decision check (
    (state = 'draft' and decided_by is null and decided_at is null and decision_note is null)
    or (state <> 'draft' and decided_by is not null and decided_at is not null and char_length(btrim(coalesce(decision_note, ''))) >= 1)
  )
);
create index idx_career_suggestions_student on career_suggestions (school_id, student_id);
create index idx_career_notes_student on career_counsellor_notes (school_id, student_id, created_at);

-- What a suggestion rests on never changes; a decided one is final.
create function public.career_suggestions_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (new.suggestion_id, new.school_id, new.student_id, new.framework_id, new.cluster_id, new.rule_version, new.evidence, new.created_at)
     is distinct from (old.suggestion_id, old.school_id, old.student_id, old.framework_id, old.cluster_id, old.rule_version, old.evidence, old.created_at) then
    raise exception 'what a suggestion rests on is never changed' using errcode = 'check_violation';
  end if;
  if old.state <> 'draft' then
    raise exception 'a decided suggestion stays as it was decided' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.career_suggestions_rules() from public, anon, authenticated, service_role;
create trigger career_suggestions_rules before update on career_suggestions for each row execute function public.career_suggestions_rules();

-- Grants.
revoke all on career_frameworks, career_clusters, career_stream_rules, career_interest_responses, career_counsellor_notes, career_suggestions from public, anon, authenticated, service_role;
revoke all on career_frameworks, career_clusters, career_stream_rules, career_interest_responses, career_counsellor_notes, career_suggestions from app_user, nca_super;
grant select on career_frameworks, career_clusters, career_stream_rules to app_user;
grant select, insert, update, delete on career_frameworks, career_clusters, career_stream_rules to nca_super;
grant select, insert on career_interest_responses, career_counsellor_notes to app_user;
grant select, insert, update on career_suggestions to app_user;
revoke update, delete on career_counsellor_notes from app_user, anon, authenticated, nca_super;

alter table career_frameworks enable row level security;
alter table career_frameworks force row level security;
alter table career_clusters enable row level security;
alter table career_clusters force row level security;
alter table career_stream_rules enable row level security;
alter table career_stream_rules force row level security;
alter table career_interest_responses enable row level security;
alter table career_interest_responses force row level security;
alter table career_counsellor_notes enable row level security;
alter table career_counsellor_notes force row level security;
alter table career_suggestions enable row level security;
alter table career_suggestions force row level security;

-- Platform content: written by the platform role; a school role reads only an adopted framework.
create policy career_frameworks_platform_all on career_frameworks for all to nca_super using (true) with check (true);
create policy career_clusters_platform_all on career_clusters for all to nca_super using (true) with check (true);
create policy career_stream_rules_platform_all on career_stream_rules for all to nca_super using (true) with check (true);
create policy career_frameworks_school_read on career_frameworks for select to app_user using (status = 'adopted');
create policy career_clusters_school_read on career_clusters for select to app_user
  using (exists (select 1 from career_frameworks f where f.framework_id = career_clusters.framework_id and f.status = 'adopted'));
create policy career_stream_rules_school_read on career_stream_rules for select to app_user
  using (exists (select 1 from career_frameworks f where f.framework_id = career_stream_rules.framework_id and f.status = 'adopted'));

-- Per-student tables: tenant isolation, narrowed by the restrictive policies below.
create policy career_interest_responses_tenant_isolation on career_interest_responses using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy career_counsellor_notes_tenant_isolation on career_counsellor_notes using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy career_suggestions_tenant_isolation on career_suggestions using (school_id = (current_setting('app.current_tenant_id', true))::uuid);

create policy career_interest_responses_office on career_interest_responses as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy career_counsellor_notes_office on career_counsellor_notes as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
);
create policy career_counsellor_notes_as_self on career_counsellor_notes as restrictive for insert with check (
  author_user_id = nullif(current_setting('app.current_user_id', true), '')::uuid
);
-- The office reads every suggestion; a teacher only an approved one of a child in their own classes now.
create policy career_suggestions_readers on career_suggestions as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
  or (
    current_setting('app.current_role', true) = 'teacher'
    and state = 'approved'
    and exists (
      select 1 from students s
      where s.school_id = career_suggestions.school_id
        and s.student_id = career_suggestions.student_id
        and s.class_id in (select unnest(public.teacher_own_class_ids()))
    )
  )
);
-- Made by a rule (run by the office); decided in the decider's own name, by the office.
create policy career_suggestions_made_as_draft on career_suggestions as restrictive for insert with check (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin']) and state = 'draft'
);
create policy career_suggestions_decided_by_office on career_suggestions as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin']))
  with check (
    current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
    and decided_by = nullif(current_setting('app.current_user_id', true), '')::uuid
  );

-- Career rows in the audit log follow the two office roles, or the person who acted.
create policy audit_career_rows_office_or_actor on audit_log as restrictive for select
  using (
    event_action not like 'career.%'
    or current_setting('app.current_role', true) in ('principal', 'school_admin')
    or actor_user_id = (nullif(current_setting('app.current_user_id', true), ''))::uuid
  );

-- No parent session reaches these tables (C230-D).
create policy career_frameworks_no_parent on public.career_frameworks as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy career_clusters_no_parent on public.career_clusters as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy career_stream_rules_no_parent on public.career_stream_rules as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy career_interest_responses_no_parent on public.career_interest_responses as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy career_counsellor_notes_no_parent on public.career_counsellor_notes as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy career_suggestions_no_parent on public.career_suggestions as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
