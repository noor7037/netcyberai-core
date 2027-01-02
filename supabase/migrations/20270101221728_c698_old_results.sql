-- C698: an old exam keeps its own children.
--
-- Promotion moves a child to the next class and keeps the class row, so "the children of class 6-A" read today is next
-- year's 6-A. Every result of a past year read that way showed the wrong children, and a family lost its child's old
-- results. Here the database says, in one place, which children an exam of a class was for:
--
--   no promotion has ended the exam's year   the children on its roll today (also an exam made for the new year
--                                           before the promotion is run)
--   a promotion has moved the class on      the children the promotion moved out of it (promotion_events), with the
--                                           roll number each had then
--   either way                              and any child with a mark in that exam for that class: one who has left or
--                                           changed section since
--
-- The rules on marks, remarks, grades, attendance and report cards, and the family's own door, all follow it.

-- 1. The roll itself; `listed` is false for a child known only by a mark (left, or changed section, since). Internal: the database's own functions call it, no role does.
create function public.exam_roll(p_school_id uuid, p_exam_id uuid, p_class_id uuid)
returns table (student_id uuid, roll_no text, listed boolean)
language sql stable security definer set search_path = '' as $$
  with x as (
    select c.session_id as class_session,
           -- An exam made before the school had sessions belongs to the year that ended at the next promotion.
           coalesce(e.session_id, (
             select r.from_session_id from public.promotion_runs r
              where r.school_id = e.school_id and r.action = 'promoted' and r.created_at >= e.created_at
                and not exists (select 1 from public.promotion_runs u where u.undoes_run_id = r.run_id)
              order by r.created_at limit 1)) as exam_session
      from public.exams e
      join public.classes c on c.school_id = e.school_id and c.class_id = p_class_id
     where e.school_id = p_school_id and e.exam_id = p_exam_id
  ), y as (
    select x.exam_session,
           (x.exam_session <> x.class_session
            and exists (select 1 from public.promotion_runs r
                         where r.school_id = p_school_id and r.action = 'promoted' and r.from_session_id = x.exam_session
                           and not exists (select 1 from public.promotion_runs u where u.undoes_run_id = r.run_id))) is true as past
      from x
  ), base as (
    select s.student_id, s.roll_no
      from y join public.students s on s.school_id = p_school_id and s.class_id = p_class_id and s.status in ('active', 'pending_consent')
     where not y.past
    union all
    select ev.student_id, ev.from_roll_no
      from y
      join public.promotion_events ev on ev.school_id = p_school_id and ev.from_class_id = p_class_id and ev.from_session_id = y.exam_session
                                     and ev.student_id is not null and ev.outcome in ('promoted', 'repeated', 'moved_section', 'left')
     where y.past and not exists (select 1 from public.promotion_runs u where u.undoes_run_id = ev.run_id)
  )
  select b.student_id, b.roll_no, true from base b
  union all
  -- The roll number is the child's own while they still count in this class, and unknown after a change of class.
  select s.student_id, case when s.class_id = p_class_id and not y.past then s.roll_no end, false
    from y
    join public.students s on s.school_id = p_school_id
   where s.student_id in (select m.student_id from public.marks m join public.exam_papers p on p.school_id = m.school_id and p.paper_id = m.paper_id
                           where p.school_id = p_school_id and p.exam_id = p_exam_id and p.class_id = p_class_id)
     and not exists (select 1 from base b where b.student_id = s.student_id)
$$;
revoke all on function public.exam_roll(uuid, uuid, uuid) from public, anon, authenticated, service_role, app_user, nca_super;

-- 2. The staff's door: the children of an exam's class, by name, for whoever may read that class's papers. A teacher
--    reads the children of their own classes as they were for this exam. As on the students themselves, the academic
--    coordinator is not shown a child whose consent is waiting.
create function public.exam_class_roll(p_exam_id uuid, p_class_id uuid)
returns table (student_id uuid, name text, roll_no text, admission_no text)
language sql stable security definer set search_path = '' as $$
  select s.student_id, s.name, r.roll_no, s.admission_no
    from public.exam_roll(nullif(current_setting('app.current_tenant_id', true), '')::uuid, p_exam_id, p_class_id) r
    join public.students s on s.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid and s.student_id = r.student_id
   where (coalesce(current_setting('app.current_role', true), '') in ('principal', 'school_admin', 'academic_coordinator')
          or (current_setting('app.current_role', true) = 'teacher' and p_class_id = any (public.teacher_own_class_ids())))
     and (s.status <> 'pending_consent' or current_setting('app.current_role', true) in ('teacher', 'principal', 'school_admin'))
$$;
revoke all on function public.exam_class_roll(uuid, uuid) from public, anon, authenticated, service_role, nca_super;
grant execute on function public.exam_class_roll(uuid, uuid) to app_user;

-- Whether one child is among them: yes or no, for the rules below. The app's role hears it of its own school only.
create function public.exam_has_child(p_school_id uuid, p_exam_id uuid, p_class_id uuid, p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (coalesce(current_setting('role', true), 'none') <> 'app_user' or p_school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid)
     and exists (select 1 from public.exam_roll(p_school_id, p_exam_id, p_class_id) r where r.student_id = p_student_id)
$$;
revoke all on function public.exam_has_child(uuid, uuid, uuid, uuid) from public, anon, authenticated, service_role, nca_super;
grant execute on function public.exam_has_child(uuid, uuid, uuid, uuid) to app_user;

-- 3. The rules that asked for a child of today's class now ask for a child of the exam.
create or replace function public.marks_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  paper record;
  part jsonb;
  top numeric;
  v_school uuid;
  v_paper uuid;
begin
  if tg_op = 'DELETE' then
    v_school := old.school_id;
    v_paper := old.paper_id;
  else
    v_school := new.school_id;
    v_paper := new.paper_id;
  end if;
  if tg_op = 'UPDATE' then
    if (new.mark_id, new.school_id, new.paper_id, new.component, new.student_id) is distinct from (old.mark_id, old.school_id, old.paper_id, old.component, old.student_id) then
      raise exception 'a mark''s paper, component and child never change: clear it and enter another' using errcode = 'check_violation';
    end if;
  end if;
  -- Read as the person writing: a paper they cannot read is no paper of theirs.
  select p.exam_id, p.subject_id, p.class_id, p.components, e.status into paper
    from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
   where p.school_id = v_school and p.paper_id = v_paper;
  if not found then
    raise exception 'a mark belongs to a paper of an exam' using errcode = 'foreign_key_violation';
  end if;
  if paper.status <> 'open' then
    raise exception 'the marks of this exam are no longer open for entry' using errcode = 'check_violation';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  select c into part from jsonb_array_elements(paper.components) c where c ->> 'key' = new.component;
  if part is null then
    raise exception 'a mark is for one of its paper''s components' using errcode = 'check_violation';
  end if;
  top := (part ->> 'max')::numeric;
  new.exam_id := paper.exam_id;
  new.subject_id := paper.subject_id;
  new.max_score := top;
  if new.kind = 'score' then
    if new.score is null or new.score < 0 or new.score > top then
      raise exception 'a mark lies between 0 and its component''s maximum of %', top using errcode = 'check_violation';
    end if;
    if new.score <> round(new.score, 1) then
      raise exception 'a mark has at most one decimal place' using errcode = 'check_violation';
    end if;
  end if;
  if tg_op = 'INSERT' then
    if not public.exam_has_child(new.school_id, paper.exam_id, paper.class_id, new.student_id) then
      raise exception 'a mark is for a child of its paper''s class' using errcode = 'check_violation';
    end if;
  end if;
  -- Who entered it and when: the person writing, now. When it was first recorded never changes.
  if current_user in ('app_user', 'nca_super') then
    new.entered_by := nullif(current_setting('app.current_user_id', true), '')::uuid;
  end if;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  else
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.report_remarks_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    return old;
  end if;
  if tg_op = 'UPDATE' and (new.remark_id, new.school_id, new.exam_id, new.class_id, new.student_id) is distinct from (old.remark_id, old.school_id, old.exam_id, old.class_id, old.student_id) then
    raise exception 'a remark''s exam, class and child never change' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    -- Read as the class teacher, who reads their own class's papers and children.
    if not exists (select 1 from exam_papers p where p.school_id = new.school_id and p.exam_id = new.exam_id and p.class_id = new.class_id) then
      raise exception 'a remark is for a class the exam has papers for' using errcode = 'check_violation';
    end if;
    if not public.exam_has_child(new.school_id, new.exam_id, new.class_id, new.student_id) then
      raise exception 'a remark is for a child of that class' using errcode = 'check_violation';
    end if;
  end if;
  new.remark := btrim(new.remark);
  new.written_at := now();
  return new;
end $$;

create or replace function public.co_scholastic_grades_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  co jsonb;
begin
  if tg_op = 'DELETE' then
    return old;
  end if;
  if tg_op = 'UPDATE' and (new.grade_id, new.school_id, new.exam_id, new.class_id, new.student_id, new.area) is distinct from (old.grade_id, old.school_id, old.exam_id, old.class_id, old.student_id, old.area) then
    raise exception 'a co-scholastic grade''s exam, class, child and area never change' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    if not exists (select 1 from exam_papers p where p.school_id = new.school_id and p.exam_id = new.exam_id and p.class_id = new.class_id) then
      raise exception 'a co-scholastic grade is for a class the exam has papers for' using errcode = 'check_violation';
    end if;
    if not public.exam_has_child(new.school_id, new.exam_id, new.class_id, new.student_id) then
      raise exception 'a co-scholastic grade is for a child of that class' using errcode = 'check_violation';
    end if;
  end if;
  new.area := btrim(new.area);
  new.grade := btrim(new.grade);
  select g.scheme -> 'coScholastic' into co from grading_schemes g where g.school_id = new.school_id order by g.version desc limit 1;
  if co is null or jsonb_typeof(co) <> 'object'
     or not exists (select 1 from jsonb_array_elements_text(co -> 'areas') a where a = new.area)
     or not exists (select 1 from jsonb_array_elements(co -> 'grades') x where x ->> 'grade' = new.grade) then
    raise exception 'a co-scholastic grade is one of the grading scheme''s, for one of its areas' using errcode = 'check_violation';
  end if;
  new.written_at := now();
  return new;
end $$;

-- A child who left or changed section in the middle of an exam keeps the marks they have and never holds the class back.
create or replace function public.exam_paper_progress(p_paper_id uuid) returns table (roll integer, entered integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select (select count(*)::integer from public.exam_roll(p.school_id, p.exam_id, p.class_id) s where s.listed),
         (select count(*)::integer from public.exam_roll(p.school_id, p.exam_id, p.class_id) s
           where s.listed and (select count(*) from marks m where m.school_id = p.school_id and m.paper_id = p.paper_id and m.student_id = s.student_id) >= jsonb_array_length(p.components))
    from exam_papers p
   where p.paper_id = p_paper_id
     and p.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and (coalesce(current_setting('app.current_role', true), '') in ('principal', 'school_admin', 'academic_coordinator')
          or (current_setting('app.current_role', true) = 'teacher' and p.class_id = any (public.teacher_own_class_ids())))
$$;

create or replace function public.publication_attendance(p_school_id uuid, p_exam_id uuid, p_class_id uuid, p_upto date) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select case when a.session_id is null then null else coalesce((
    select jsonb_object_agg(x.student_id::text, jsonb_build_object('present', x.present, 'days', x.days))
      from (
        select s.student_id,
               (count(m.attendance_id) filter (where m.status in ('present', 'late')))::int as present,
               count(m.attendance_id)::int as days
          from public.exam_roll(p_school_id, p_exam_id, p_class_id) s
          left join attendance m on m.school_id = p_school_id and m.student_id = s.student_id
                                and m.date >= a.start_date and m.date <= least(a.end_date, p_upto)
         group by s.student_id
      ) x
  ), '{}'::jsonb) end
    from exams e left join academic_sessions a on a.school_id = e.school_id and a.session_id = e.session_id
   where e.school_id = p_school_id and e.exam_id = p_exam_id
     and (coalesce(current_setting('role', true), 'none') <> 'app_user'
          or (p_school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
              and coalesce(current_setting('app.current_role', true), '') in ('principal', 'school_admin', 'academic_coordinator')))
$$;

alter policy result_pdfs_made_by_office on result_pdfs with check (
  (
    (current_setting('app.current_role', true) = any (array['principal', 'school_admin'])
     and made_by = nullif(current_setting('app.current_user_id', true), '')::uuid)
    or (kind = 'report_card'
        and current_setting('app.current_role', true) = 'principal'
        and coalesce(current_setting('app.current_job', true), '') = 'exams.report_cards'
        and made_by = (select x.published_by from exam_publications x where x.school_id = result_pdfs.school_id and x.publication_id = result_pdfs.publication_id))
  )
  and exists (select 1 from exam_publications x
               where x.school_id = result_pdfs.school_id and x.publication_id = result_pdfs.publication_id
                 and x.exam_id = result_pdfs.exam_id and x.class_id = result_pdfs.class_id and x.reopened_at is null)
  and public.exam_has_child(result_pdfs.school_id, result_pdfs.exam_id, result_pdfs.class_id, result_pdfs.student_id)
);

-- 4. The family's door: a publication is the child's own when the child is among its children, whatever class the
--    child is in today. Never the results of the class above, which the child has only just joined.
create function public.guardian_child_publications()
returns table (student_id uuid, exam_id uuid, class_id uuid, version integer, scheme jsonb, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.student_id, x.exam_id, x.class_id, x.version, x.scheme, x.published_at
    from public.exam_publications x
    cross join lateral public.exam_roll(x.school_id, x.exam_id, x.class_id) r
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and x.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and x.reopened_at is null
     and r.student_id = any ((select public.guardian_student_ids())::uuid[])
$$;
revoke all on function public.guardian_child_publications() from public, anon, authenticated, service_role, nca_super;
grant execute on function public.guardian_child_publications() to app_user;

create or replace function public.guardian_publications()
returns table (exam_id uuid, class_id uuid, version integer, scheme jsonb, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (c.exam_id, c.class_id) c.exam_id, c.class_id, c.version, c.scheme, c.published_at
    from public.guardian_child_publications() c
   order by c.exam_id, c.class_id
$$;

create or replace function public.guardian_exam_outputs()
returns table (exam_id uuid, class_id uuid, version integer, made_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select x.exam_id, x.class_id, x.version, o.made_at
    from public.exam_outputs o
    join public.exam_publications x on x.school_id = o.school_id and x.publication_id = o.publication_id
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and o.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and x.reopened_at is null
     and exists (select 1 from public.guardian_child_publications() c where c.exam_id = x.exam_id and c.class_id = x.class_id)
$$;

create or replace function public.guardian_recognition()
returns table (exam_id uuid, student_id uuid, kind text, subject text, now_percent numeric, then_percent numeric)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select x.school_id, x.exam_id, st.student_id, x.recognition -> st.student_id::text as r
      from public.exam_publications x
      join public.students st on st.school_id = x.school_id
     where coalesce(current_setting('app.current_role', true), '') = 'parent'
       and x.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
       and x.reopened_at is null
       and st.student_id = any ((select public.guardian_student_ids())::uuid[])
       and jsonb_typeof(x.recognition -> st.student_id::text) = 'object'
       and public.school_plan_has_feature(x.school_id, 'personal-best')
  )
  select m.exam_id, m.student_id, 'personal_best'::text, sb.name, (b ->> 'now')::numeric, (b ->> 'best')::numeric
    from mine m
    cross join lateral jsonb_array_elements(case when jsonb_typeof(m.r -> 'personalBest') = 'array' then m.r -> 'personalBest' else '[]'::jsonb end) b
    join public.subjects sb on sb.school_id = m.school_id and sb.subject_id::text = b ->> 'subjectId'
  union all
  select m.exam_id, m.student_id, 'most_improved'::text, sb.name, (m.r #>> '{mostImproved,now}')::numeric, (m.r #>> '{mostImproved,before}')::numeric
    from mine m
    join public.subjects sb on sb.school_id = m.school_id and sb.subject_id::text = m.r #>> '{mostImproved,subjectId}'
   where jsonb_typeof(m.r -> 'mostImproved') = 'object'
$$;
