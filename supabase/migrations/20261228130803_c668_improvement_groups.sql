-- C668: improvement groups (the one-month pilot, founder 28 Dec 2026). A school picks a few children of one class and one
-- subject, tests them on the chapters due this month, and tests them again after a month on the same chapters with other
-- questions of the same kind. Each child is compared only with their own first test.
--
-- 1. improvement_groups: the class, the subject and its book, the chapters, the dates, the points of improvement the
--    school and NetCyberAI agreed, and both tests' questions, fixed when the group is made (no update right on them), so
--    neither test can be changed after a result is seen. The office may stop a group; it is never removed.
-- 2. improvement_members: the children, fixed with the group.
-- 3. improvement_answers: what a child marked, one row per child and test (-1 = left blank). The score is counted by the
--    server from the fixed questions; no score is ever typed.
-- 4. The first test's answers close when the second paper opens (two days before the last day), and the second test's
--    answers open then: a start result cannot be lowered once the end is in sight.

create table public.improvement_groups (
  group_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools(school_id),
  class_id uuid not null,
  subject text not null check (subject ~ '^[a-z_]{2,30}$'),
  book_id text not null check (char_length(book_id) between 2 and 60),
  chapters jsonb not null check (jsonb_typeof(chapters) = 'array' and jsonb_array_length(chapters) between 1 and 6),
  starts_on date not null,
  ends_on date not null,
  target_points smallint not null check (target_points between 1 and 60),
  start_test jsonb not null check (jsonb_typeof(start_test) = 'array' and jsonb_array_length(start_test) between 10 and 30),
  end_test jsonb not null check (jsonb_typeof(end_test) = 'array' and jsonb_array_length(end_test) = jsonb_array_length(start_test)),
  created_by uuid not null,
  created_at timestamptz not null default now(),
  stopped_by uuid,
  stopped_at timestamptz,
  unique (school_id, group_id, class_id),
  foreign key (school_id, class_id) references classes(school_id, class_id),
  foreign key (school_id, created_by) references users(school_id, user_id),
  foreign key (school_id, stopped_by) references users(school_id, user_id),
  check (ends_on between starts_on + 14 and starts_on + 62),
  check ((stopped_by is null) = (stopped_at is null))
);
create index idx_improvement_groups_school on public.improvement_groups (school_id, created_at desc);

create table public.improvement_members (
  school_id uuid not null references schools(school_id),
  group_id uuid not null,
  class_id uuid not null,
  student_id uuid not null,
  primary key (group_id, student_id),
  unique (school_id, group_id, class_id, student_id),
  foreign key (school_id, group_id, class_id) references improvement_groups(school_id, group_id, class_id),
  foreign key (school_id, student_id) references students(school_id, student_id)
);
create index idx_improvement_members_student on public.improvement_members (school_id, student_id);

create table public.improvement_answers (
  school_id uuid not null references schools(school_id),
  group_id uuid not null,
  class_id uuid not null,
  student_id uuid not null,
  test text not null check (test in ('start', 'end')),
  answers smallint[] not null check (cardinality(answers) between 10 and 30 and -1 <= all (answers) and 3 >= all (answers)),
  entered_by uuid not null,
  entered_at timestamptz not null default now(),
  primary key (group_id, student_id, test),
  foreign key (school_id, group_id, class_id, student_id) references improvement_members(school_id, group_id, class_id, student_id),
  foreign key (school_id, entered_by) references users(school_id, user_id)
);

create function public.improvement_answers_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  g record;
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if tg_op = 'UPDATE' and (new.group_id, new.student_id, new.test) is distinct from (old.group_id, old.student_id, old.test) then
    raise exception 'an answer row stays with its child and test' using errcode = 'check_violation';
  end if;
  select ends_on, stopped_at, jsonb_array_length(start_test) as questions into g
    from public.improvement_groups where school_id = new.school_id and group_id = new.group_id;
  if g.stopped_at is not null then
    raise exception 'the group is stopped' using errcode = 'check_violation';
  end if;
  if cardinality(new.answers) <> g.questions then
    raise exception 'one answer for each question' using errcode = 'check_violation';
  end if;
  if new.test = 'start' and today >= g.ends_on - 2 then
    raise exception 'the first test is closed' using errcode = 'check_violation';
  end if;
  if new.test = 'end' and today < g.ends_on - 2 then
    raise exception 'the second test is not open yet' using errcode = 'check_violation';
  end if;
  new.entered_at := now();
  return new;
end $$;
revoke all on function public.improvement_answers_rules() from public, anon, authenticated, service_role;
create trigger improvement_answers_rules before insert or update on public.improvement_answers
  for each row execute function public.improvement_answers_rules();

revoke all on public.improvement_groups, public.improvement_members, public.improvement_answers from public, anon, authenticated, app_backend;
grant select, insert on public.improvement_groups to app_user, nca_super;
grant update (stopped_by, stopped_at) on public.improvement_groups to app_user, nca_super;
grant select, insert on public.improvement_members to app_user, nca_super;
grant select, insert, update on public.improvement_answers to app_user, nca_super;

alter table public.improvement_groups enable row level security;
alter table public.improvement_groups force row level security;
alter table public.improvement_members enable row level security;
alter table public.improvement_members force row level security;
alter table public.improvement_answers enable row level security;
alter table public.improvement_answers force row level security;

create policy improvement_groups_tenant_isolation on public.improvement_groups
  using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy improvement_members_tenant_isolation on public.improvement_members
  using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy improvement_answers_tenant_isolation on public.improvement_answers
  using (school_id = (current_setting('app.current_tenant_id', true))::uuid);

-- The office reads every group; a teacher, their own classes'. Nobody else (a parent or an accountant reads none).
create policy improvement_groups_staff on public.improvement_groups as restrictive for all
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin'])
         or (current_setting('app.current_role', true) = 'teacher' and class_id = any (public.teacher_own_class_ids())));
create policy improvement_members_staff on public.improvement_members as restrictive for all
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin'])
         or (current_setting('app.current_role', true) = 'teacher' and class_id = any (public.teacher_own_class_ids())));
create policy improvement_answers_staff on public.improvement_answers as restrictive for all
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin'])
         or (current_setting('app.current_role', true) = 'teacher' and class_id = any (public.teacher_own_class_ids())));

-- Only the office makes or stops a group, in its own name; answers are entered in one's own name.
create policy improvement_groups_office_insert on public.improvement_groups as restrictive for insert
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator'])
              and created_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
create policy improvement_groups_office_update on public.improvement_groups as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator']))
  with check (stopped_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
create policy improvement_members_office_insert on public.improvement_members as restrictive for insert
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator']));
create policy improvement_answers_as_self_insert on public.improvement_answers as restrictive for insert
  with check (entered_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
create policy improvement_answers_as_self_update on public.improvement_answers as restrictive for update
  with check (entered_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
