-- Slice 3 (docs/48): a parent's study priorities for a child. The tutor gives them extra time in the child's next turns.
--
--   family.study_priorities  a subject, optionally one topic of the child's own syllabus, and a skill from a fixed list.
--                            No free text, so nothing personal can reach the tutor's prompt through it. At most 5 a
--                            child (the app checks; the table allows no more than 8, so a race cannot grow it).
--   Who:                     the parent sets and removes them. On a child's own phone (app.current_child_id) the
--                            child's tutor may read that one child's, and nothing may be written.
--   Not "focus":             family.focus_* belongs to the Focus Lock (M2b).

create table family.study_priorities (
  priority_id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  child_id uuid not null,
  subject text not null check (subject ~ '^[a-z][a-z_]{1,29}$'),
  topic_key text check (topic_key is null or topic_key ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$'),
  skill text not null check (skill in ('understanding', 'practice', 'revision', 'reading', 'writing', 'speaking', 'exam_prep')),
  created_at timestamptz not null default now(),
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade
);
create unique index study_priorities_one on family.study_priorities (child_id, subject, coalesce(topic_key, ''), skill);
create index idx_family_study_priorities_account on family.study_priorities (account_id);

alter table family.study_priorities enable row level security;
alter table family.study_priorities force row level security;
revoke all on family.study_priorities from public, anon, authenticated, app_user, nca_super;

create policy study_priorities_own on family.study_priorities as permissive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy study_priorities_own_only on family.study_priorities as restrictive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy study_priorities_one_child on family.study_priorities as restrictive for all to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid)
  with check (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid);
-- Only the parent's own session writes: never a child's phone.
create policy study_priorities_parent_adds on family.study_priorities as restrictive for insert to family_app
  with check (nullif(current_setting('app.current_child_id', true), '') is null);
create policy study_priorities_parent_removes on family.study_priorities as restrictive for delete to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null);

grant select, insert, delete on family.study_priorities to family_app;

-- At most 8 rows a child, whatever the app does (the app's own limit is 5).
create function family.study_priorities_cap() returns trigger
language plpgsql set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.child_id::text, 7));
  if (select count(*) from family.study_priorities p where p.child_id = new.child_id) >= 8 then
    raise exception 'too many study priorities for one child' using errcode = '23514';
  end if;
  return new;
end
$$;
revoke all on function family.study_priorities_cap() from public, anon, authenticated, service_role;
create trigger study_priorities_cap before insert on family.study_priorities
  for each row execute function family.study_priorities_cap();
