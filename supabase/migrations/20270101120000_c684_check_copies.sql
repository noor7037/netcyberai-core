-- C684 (check copies in four steps): a teacher checks a class test without the office making an exam first.
--
-- 1. exams.quick: a class test started from "Check copies". Its type stays "other", so it counts in no report card
--    unless the office says so.
-- 2. Three functions, the only way a teacher makes or removes an exam. The policies of C214 stay as they are (only
--    the office inserts an exam or a paper directly), and a teacher could not read an exam back before its paper
--    exists, so these run as their owner and check the person themselves, with the same rule as everywhere else
--    (may_enter_marks: the subject's teacher, the class teacher, or the office):
--      start_class_test    one exam, one paper of one class and subject, one part, dated today in India, in the
--                          school's current session, in the signed-in person's own name;
--      class_test_total    sets that one part's total from the saved questions, only while no mark is entered;
--      remove_class_test   removes one started by mistake, only while it has no marks, copies, printed bubble
--                          sheets or online sittings.
-- 3. The gateway workload exams.read_question_paper: a photographed page of a question paper, read into the questions
--    form for the teacher to correct. Shaped as admissions.document_read (C566): no provider of its own, so it runs on
--    exams.read_pages's chain. A photo can show a child's name or handwriting, so it carries a child's words: only a
--    provider cleared for minors may serve it. Nothing of the photo is stored.

alter table exams add column quick boolean not null default false;

-- C214's rules of a paper, with that one exception.
create or replace function public.exam_papers_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  problem text;
  units_changed boolean;
  me uuid := nullif(current_setting('app.current_user_id', true), '')::uuid;
begin
  problem := exam_paper_components_problem(new.components);
  if problem is not null then
    raise exception 'exam paper: %', problem using errcode = 'check_violation';
  end if;
  units_changed := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    units_changed := new.unit_ids is distinct from old.unit_ids;
  end if;
  if units_changed then
    if (select count(distinct u) from unnest(new.unit_ids) u) <> cardinality(new.unit_ids) then
      raise exception 'a chapter is listed once on a paper' using errcode = 'check_violation';
    end if;
    -- Read as the person writing, who reads the syllabus map of the paper's class.
    if exists (select 1 from unnest(new.unit_ids) u
                where not exists (select 1 from syllabus_units su
                                   where su.school_id = new.school_id and su.unit_id = u and su.class_id = new.class_id and su.subject_id = new.subject_id)) then
      raise exception 'a paper''s chapters are units of the syllabus map of its class and subject' using errcode = 'check_violation';
    end if;
  end if;
  if tg_op = 'INSERT' then
    if new.created_by is null and current_user in ('app_user', 'nca_super') then
      raise exception 'a paper says who made it' using errcode = 'check_violation';
    end if;
    new.entered_by := null;
    new.entered_at := null;
    new.created_at := now();
    return new;
  end if;
  if (new.paper_id, new.school_id, new.exam_id, new.class_id, new.subject_id, new.created_by, new.created_at)
     is distinct from (old.paper_id, old.school_id, old.exam_id, old.class_id, old.subject_id, old.created_by, old.created_at) then
    raise exception 'a paper''s exam, class and subject, and who made it, never change' using errcode = 'check_violation';
  end if;
  if new.components is distinct from old.components and exists (select 1 from marks m where m.school_id = old.school_id and m.paper_id = old.paper_id) then
    raise exception 'a paper''s components and maxima are fixed once a mark is entered' using errcode = 'check_violation';
  end if;
  -- A teacher records only that the marks are entered: never the date, the chapters or the maxima. The one exception
  -- (C684) is the total of a class test, set by class_test_total() below from the questions the teacher saved.
  if coalesce(current_setting('app.current_role', true), '') = 'teacher'
     and (new.paper_date, new.unit_ids, new.components) is distinct from (old.paper_date, old.unit_ids, old.components)
     and not (current_user not in ('app_user', 'nca_super')
              and (new.paper_date, new.unit_ids) is not distinct from (old.paper_date, old.unit_ids)
              and exists (select 1 from exams e where e.school_id = old.school_id and e.exam_id = old.exam_id and e.quick)) then
    raise exception 'a teacher records only that a paper''s marks are entered' using errcode = 'insufficient_privilege';
  end if;
  if new.entered_by is distinct from old.entered_by then
    if new.entered_by is not null and current_user in ('app_user', 'nca_super') and new.entered_by is distinct from me then
      raise exception 'a paper is recorded as entered in one''s own name' using errcode = 'check_violation';
    end if;
    -- Entered means every child on the roll has a mark, absent or exempt for every component (exam_paper_progress,
    -- below: counted over the whole roll).
    if new.entered_by is not null and current_user in ('app_user', 'nca_super')
       and exists (select 1 from exam_paper_progress(new.paper_id) g where g.roll = 0 or g.entered < g.roll) then
      raise exception 'a paper is recorded as entered only when every child on its roll has a mark, absent or exempt' using errcode = 'check_violation';
    end if;
    new.entered_at := case when new.entered_by is null then null else now() end;
  else
    -- When it was entered is written by this trigger only.
    new.entered_at := old.entered_at;
  end if;
  return new;
end $$;
revoke all on function public.exam_papers_rules() from public, anon, authenticated, service_role;

create function public.start_class_test(p_class_id uuid, p_subject_id uuid, p_name text, p_part jsonb, p_paper_id uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  v_me uuid := nullif(current_setting('app.current_user_id', true), '')::uuid;
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_session uuid;
  v_exam uuid;
  v_paper uuid;
  v_n integer := 1;
begin
  if v_school is null or v_me is null or not public.may_enter_marks(p_class_id, p_subject_id) then
    raise exception 'a class test is started by someone who may enter its marks' using errcode = 'insufficient_privilege';
  end if;
  if char_length(v_name) not between 1 and 110 then
    raise exception 'a class test has a name of 1 to 110 characters' using errcode = 'check_violation';
  end if;
  select s.session_id into v_session from academic_sessions s where s.school_id = v_school and s.is_current order by s.start_date desc limit 1;
  -- Two tests of a class and subject on one day are "...", "... (2)".
  loop
    insert into exams (school_id, name, session_id, exam_type, quick, created_by)
    values (v_school, case when v_n = 1 then v_name else v_name || ' (' || v_n || ')' end, v_session, 'other', true, v_me)
    on conflict do nothing
    returning exam_id into v_exam;
    exit when v_exam is not null;
    v_n := v_n + 1;
    if v_n > 200 then
      raise exception 'there are too many tests of this name' using errcode = 'unique_violation';
    end if;
  end loop;
  -- p_paper_id: the screen's own id for the test, so a save sent twice cannot make two.
  -- The composite keys hold the class and the subject to this school; the paper's trigger checks the part.
  insert into exam_papers (paper_id, school_id, exam_id, class_id, subject_id, paper_date, components, created_by)
  values (coalesce(p_paper_id, gen_random_uuid()), v_school, v_exam, p_class_id, p_subject_id, (now() at time zone 'Asia/Kolkata')::date, jsonb_build_array(p_part), v_me)
  returning paper_id into v_paper;
  return v_paper;
end $$;

create function public.class_test_total(p_paper_id uuid, p_max numeric) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.may_mark_paper(p_paper_id) then
    return false;
  end if;
  update exam_papers p
     set components = jsonb_set(p.components, '{0,max}', to_jsonb(p_max))
    from exams e
   where p.paper_id = p_paper_id
     and p.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and e.school_id = p.school_id and e.exam_id = p.exam_id and e.quick
     and jsonb_array_length(p.components) = 1
     and (p.components -> 0 ->> 'max')::numeric is distinct from p_max
     and not exists (select 1 from marks m where m.school_id = p.school_id and m.paper_id = p.paper_id);
  return found;
end $$;

create function public.remove_class_test(p_paper_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  v_exam uuid;
begin
  if not public.may_mark_paper(p_paper_id) then
    return false;
  end if;
  -- The one who started it, or the office.
  select p.exam_id into v_exam
    from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
   where p.school_id = v_school and p.paper_id = p_paper_id and e.quick
     and (e.created_by = nullif(current_setting('app.current_user_id', true), '')::uuid
          or current_setting('app.current_role', true) in ('principal', 'school_admin', 'academic_coordinator'))
     and not exists (select 1 from marks m where m.school_id = p.school_id and m.exam_id = p.exam_id)
     and not exists (select 1 from marking_uploads u where u.school_id = p.school_id and u.paper_id = p.paper_id)
     and not exists (select 1 from bubble_sheets b where b.school_id = p.school_id and b.paper_id = p.paper_id)
     and not exists (select 1 from online_attempts a where a.school_id = p.school_id and a.paper_id = p.paper_id)
     and not exists (select 1 from exam_papers o where o.school_id = p.school_id and o.exam_id = p.exam_id and o.paper_id <> p.paper_id)
   for update of p;
  if v_exam is null then
    return false;
  end if;
  begin
    delete from exam_papers where school_id = v_school and paper_id = p_paper_id;
    delete from exams where school_id = v_school and exam_id = v_exam;
  exception when foreign_key_violation then
    return false; -- something else was recorded for it: it stays, whole
  end;
  return true;
end $$;

revoke all on function public.start_class_test(uuid, uuid, text, jsonb, uuid) from public, anon, authenticated, service_role;
revoke all on function public.class_test_total(uuid, numeric) from public, anon, authenticated, service_role;
revoke all on function public.remove_class_test(uuid) from public, anon, authenticated, service_role;
grant execute on function public.start_class_test(uuid, uuid, text, jsonb, uuid) to app_user;
grant execute on function public.class_test_total(uuid, numeric) to app_user;
grant execute on function public.remove_class_test(uuid) to app_user;

insert into control.ai_profiles (profile_id, provider_id, model, prompt_version, carries_child_words, max_output_tokens)
values ('exams.read_question_paper', null, null, 'v1', true, 12000)
on conflict (profile_id) do nothing;

alter policy ai_profiles_staff_read on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read', 'exams.read_question_paper'));
alter policy ai_profiles_staff_only on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read', 'exams.read_question_paper')) with check (false);
