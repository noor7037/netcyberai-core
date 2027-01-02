-- C722: a school uploads its own syllabus.
--
-- 1. syllabus_units_used: which topics of the syllabus map something refers to, so "replace what is not taught yet" (and
--    removing one topic) leaves them. A lesson in the classwork log, a saved teaching note, a test's chapters or a
--    test's question. It runs as its owner because a person may not see all of those (a teacher reads only their own
--    subjects' lessons) and would otherwise meet a foreign key's refusal; it answers only for the person's own school,
--    to those who write the map, a teacher for their own classes, and gives nothing but the topics' ids.
-- 2. The gateway workload academics.syllabus_read: a page that lists chapters, read into a draft the person checks. It
--    starts on the providers and models family.syllabus_extract has (a parent's photo of the same page). A printed
--    book's titles, never a child's words.

create function public.syllabus_units_used(p_class_ids uuid[], p_subject_ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select u.unit_id
    from syllabus_units u
    join (select distinct w.class_id, w.subject_id from unnest(p_class_ids, p_subject_ids) as w(class_id, subject_id)) want
      on want.class_id = u.class_id and want.subject_id = u.subject_id
   where u.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'teacher', 'super_admin'])
     and (current_setting('app.current_role', true) <> 'teacher' or u.class_id = any (public.teacher_own_class_ids()))
     and (exists (select 1 from syllabus_progress p where p.school_id = u.school_id and p.unit_id = u.unit_id)
       or exists (select 1 from teaching_notes n where n.school_id = u.school_id and n.unit_id = u.unit_id)
       or exists (select 1 from exam_papers e where e.school_id = u.school_id and e.class_id = u.class_id and e.subject_id = u.subject_id and u.unit_id = any (e.unit_ids))
       or exists (select 1 from marking_questions q where q.school_id = u.school_id and q.unit_id = u.unit_id))
$$;
revoke all on function public.syllabus_units_used(uuid[], uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.syllabus_units_used(uuid[], uuid[]) to app_user;

insert into control.ai_profiles (profile_id, provider_id, model, fallback, prompt_version, max_output_tokens, carries_child_words, enabled)
select 'academics.syllabus_read', f.provider_id, f.model, f.fallback, 'v1', 6000, false, true
  from control.ai_profiles f where f.profile_id = 'family.syllabus_extract'
on conflict (profile_id) do nothing;

alter policy ai_profiles_staff_read on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read', 'exams.read_question_paper', 'academics.syllabus_read'));
alter policy ai_profiles_staff_only on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read', 'exams.read_question_paper', 'academics.syllabus_read')) with check (false);
