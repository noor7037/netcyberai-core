-- C669: who did their part, week by week (pilot slice 2). A school's improvement group shows, for each week, whether the
-- lesson was recorded (the school's own syllabus_progress), on how many days each child practised the group's subject in
-- the family app, and whether the parent tapped "I have checked". The last two only after the parent's own yes.
--
-- 1. family.consents gains 'practice_share': the parent's yes or no, append-only like the others, off until given.
-- 2. family.practice_checks: the parent's weekly tap, one row a child, group and week, never changed.
-- 3. public.guardian_improvement_groups(): the running groups of the signed-in guardian's own children, so the family app
--    knows whom to ask. No test, mark, target or other child.
-- 4. public.improvement_home_weeks(group): the school's one door to home practice. Counts of days and the parent's taps,
--    for the children of one group of the caller's own school (a teacher: own classes). Never an answer, a question, a
--    topic, a time, a parent's name or an account. Without the parent's latest yes it says only "connected".

alter table family.consents drop constraint consents_purpose_check;
alter table family.consents add constraint consents_purpose_check
  check (purpose in ('study_core', 'school_link', 'opportunity_matching', 'photo_input', 'english_programme', 'voice_practice', 'offers', 'practice_share'));

create table family.practice_checks (
  account_id uuid not null,
  child_id uuid not null,
  group_id uuid not null,
  week smallint not null check (week between 1 and 9),
  checked_at timestamptz not null default now(),
  primary key (child_id, group_id, week),
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade
);
create index idx_family_practice_checks_account on family.practice_checks (account_id);
alter table family.practice_checks enable row level security;
alter table family.practice_checks force row level security;
revoke all on family.practice_checks from public, anon, authenticated, app_user, nca_super;
create policy practice_checks_own on family.practice_checks as permissive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy practice_checks_own_only on family.practice_checks as restrictive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
-- The parent's own session only: a child's phone neither reads nor writes these.
create policy practice_checks_parent_only on family.practice_checks as restrictive for all to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null)
  with check (nullif(current_setting('app.current_child_id', true), '') is null);
grant select, insert on family.practice_checks to family_app;

create function public.guardian_improvement_groups()
returns table (student_id uuid, group_id uuid, subject text, starts_on date, ends_on date)
language sql stable security definer set search_path = '' as $$
  select s.student_id, g.group_id, g.subject, g.starts_on, g.ends_on
    from public.improvement_groups g
    join public.improvement_members m on m.school_id = g.school_id and m.group_id = g.group_id
    join public.students s on s.school_id = m.school_id and s.student_id = m.student_id and s.class_id = m.class_id and s.status = 'active'
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and g.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and s.student_id = any ((select public.guardian_student_ids())::uuid[])
     and g.stopped_at is null
     and (now() at time zone 'Asia/Kolkata')::date between g.starts_on and g.ends_on
   order by g.starts_on, g.group_id
$$;
revoke all on function public.guardian_improvement_groups() from public, anon, authenticated, service_role;
grant execute on function public.guardian_improvement_groups() to app_user;

create function public.improvement_home_weeks(p_group uuid)
returns table (student_id uuid, connected boolean, shared boolean, practice_days integer[], checked boolean[])
language sql stable security definer set search_path = '' as $$
  with g as (
    select x.group_id, x.school_id, x.class_id, x.subject, x.starts_on,
           least(x.ends_on, coalesce((x.stopped_at at time zone 'Asia/Kolkata')::date, x.ends_on)) as last_day,
           (x.ends_on - x.starts_on) / 7 + 1 as weeks
      from public.improvement_groups x
     where x.group_id = p_group
       and x.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
       and (coalesce(current_setting('app.current_role', true), '') in ('principal', 'school_admin', 'academic_coordinator')
            or (coalesce(current_setting('app.current_role', true), '') = 'teacher' and x.class_id = any (public.teacher_own_class_ids())))
  ),
  kids as (
    select s.student_id
      from g
      join public.improvement_members m on m.school_id = g.school_id and m.group_id = g.group_id
      join public.students s on s.school_id = m.school_id and s.student_id = m.student_id and s.class_id = m.class_id and s.status = 'active'
  ),
  -- The open links of these children, through a guardian still on the school's record, with the account's latest answer; a parent
  -- who switched learning off altogether shares nothing either.
  links as (
    select k.student_id, cl.account_id, cl.child_id,
           coalesce((select c.granted from family.consents c
                      where c.account_id = cl.account_id and c.purpose = 'practice_share' order by c.created_at desc limit 1), false)
           and coalesce((select c.granted from family.consents c
                          where c.account_id = cl.account_id and c.purpose = 'study_core' order by c.created_at desc limit 1), false) as yes
      from kids k
      join family.child_links cl on cl.student_id = k.student_id
      join family.school_links l on l.link_id = cl.link_id and l.account_id = cl.account_id and l.revoked_at is null
      join g on g.school_id = l.school_id
      join public.parents p on p.school_id = l.school_id and p.parent_id = l.parent_id and p.merged_into is null
      join public.parent_student_map pm on pm.school_id = l.school_id and pm.parent_id = l.parent_id and pm.student_id = k.student_id
  ),
  -- A day counts when the child answered a question, handed in a chapter test, or asked the tutor, in this subject.
  days as (
    select l.student_id, a.answered_on as day
      from links l cross join g join family.attempts a on a.account_id = l.account_id and a.child_id = l.child_id and a.subject = g.subject
     where l.yes
    union
    select l.student_id, (t.submitted_at at time zone 'Asia/Kolkata')::date
      from links l cross join g join family.chapter_test_attempts t on t.account_id = l.account_id and t.child_id = l.child_id and split_part(t.chapter_key, '.', 3) = g.subject
     where l.yes
    union
    select l.student_id, (m.created_at at time zone 'Asia/Kolkata')::date
      from links l cross join g
      join family.tutor_conversations c on c.account_id = l.account_id and c.child_id = l.child_id and c.subject = g.subject
      join family.tutor_messages m on m.conversation_id = c.conversation_id and m.account_id = c.account_id and m.child_id = c.child_id and m.role = 'child'
     where l.yes
  )
  select k.student_id,
         exists (select 1 from links l where l.student_id = k.student_id),
         exists (select 1 from links l where l.student_id = k.student_id and l.yes),
         array(select (select count(*)::integer from days d
                        where d.student_id = k.student_id and d.day between g.starts_on + (w - 1) * 7 and least(g.starts_on + w * 7 - 1, g.last_day))
                 from generate_series(1, g.weeks) w order by w),
         array(select exists (select 1 from links l join family.practice_checks pc on pc.account_id = l.account_id and pc.child_id = l.child_id
                               where l.student_id = k.student_id and l.yes and pc.group_id = g.group_id and pc.week = w)
                 from generate_series(1, g.weeks) w order by w)
    from kids k cross join g
$$;
revoke all on function public.improvement_home_weeks(uuid) from public, anon, authenticated, service_role;
grant execute on function public.improvement_home_weeks(uuid) to app_user;
