-- C712: the parents of a child who has left still read that child's results, dues, receipts and certificates.
--
-- guardian_student_ids() names the guardian's children who are on the roll, so the day the office marked a child as left
-- (C700), or a promotion did, everything of that child closed for the family: the last results, what is still owed, the
-- receipts, and the transfer certificate they had just asked for.
--
-- guardian_record_student_ids() names the same children and the ones who have left, on the same terms: linked to this
-- guardian by the school, and the school's consent for the child's records stands (withdrawn: nothing is read). Only the
-- rules below use it: the record of what was. Everything of the day (homework, notices, events, timetable, the daily
-- message, meetings, coming exams, online tests, leave and complaints) and every write keep guardian_student_ids().

create function public.guardian_record_student_ids() returns uuid[]
language sql stable security invoker set search_path = '' as $$
  select coalesce(array_agg(s.student_id), '{}'::uuid[])
    from public.students s
    join public.parent_student_map m on m.student_id = s.student_id and m.school_id = s.school_id
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and m.parent_id = nullif(current_setting('app.current_user_id', true), '')::uuid
     and s.status in ('active', 'inactive', 'transferred')
     and (exists (select 1 from public.schools sc where sc.school_id = s.school_id and sc.is_test_fixture)
          or coalesce((select c.granted from public.consent_ledger c
                        where c.student_id = s.student_id and c.purpose = 'core_records'
                        order by c.created_at desc limit 1), false))
$$;
revoke all on function public.guardian_record_student_ids() from public, anon, authenticated, service_role, nca_super;
grant execute on function public.guardian_record_student_ids() to app_user;

-- 1. Results: the publications that hold the child, and what hangs on them. Papers, exams and subject names follow from
--    guardian_child_publications() as they stand.
create or replace function public.guardian_child_publications()
returns table (student_id uuid, exam_id uuid, class_id uuid, version integer, scheme jsonb, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.student_id, x.exam_id, x.class_id, x.version, x.scheme, x.published_at
    from public.exam_publications x
    cross join lateral public.exam_roll(x.school_id, x.exam_id, x.class_id) r
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and x.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and x.reopened_at is null
     and r.student_id = any ((select public.guardian_record_student_ids())::uuid[])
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
       and st.student_id = any ((select public.guardian_record_student_ids())::uuid[])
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

create or replace function public.guardian_report_cards()
returns table (exam_id uuid, class_id uuid, student_id uuid, storage_key text, file_name text)
language sql stable security definer set search_path = '' as $$
  select p.exam_id, p.class_id, p.student_id, p.storage_key, p.file_name
    from public.result_pdfs p
    join public.exam_publications x on x.school_id = p.school_id and x.publication_id = p.publication_id and x.reopened_at is null
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and p.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and p.kind = 'report_card'
     and p.deleted_at is null
     and p.student_id = any ((select public.guardian_record_student_ids())::uuid[])
$$;

create or replace function public.guardian_hpc_cards()
returns table (session_id uuid, student_id uuid, version integer, storage_key text, file_name text, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.session_id, c.student_id, c.version, c.storage_key, c.file_name, c.published_at
    from public.hpc_cards c
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and c.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and c.student_id = any ((select public.guardian_record_student_ids())::uuid[])
$$;

-- The checked answer sheets of those results, while the school lets families see them.
create or replace function public.guardian_marking_sheets() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.sheet_id
    from public.marking_sheets s
    join public.exam_papers p on p.school_id = s.school_id and p.paper_id = s.paper_id
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and s.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and s.state = 'approved'
     and not ('changed' = any (s.flags))
     and s.student_id = any ((select public.guardian_record_student_ids())::uuid[])
     and (p.exam_id, p.class_id) in (select g.exam_id, g.class_id from public.guardian_publications() g)
     and public.families_see_scripts(s.school_id)
$$;

alter policy parent_scope_marks on public.marks
  using (current_setting('app.current_role', true) <> 'parent'
         or (student_id = any ((select public.guardian_record_student_ids())::uuid[])
             and paper_id in (select p.paper_id from public.exam_papers p)));
alter policy report_remarks_no_parent on public.report_remarks
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or (student_id = any ((select public.guardian_record_student_ids())::uuid[])
             and exists (select 1 from public.exam_papers p where p.exam_id = report_remarks.exam_id and p.class_id = report_remarks.class_id)));
alter policy report_remarks_readers on public.report_remarks
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator'])
         or (current_setting('app.current_role', true) = 'teacher' and class_id in (select unnest(teacher_own_class_ids())))
         or (current_setting('app.current_role', true) = 'parent'
             and student_id = any ((select public.guardian_record_student_ids())::uuid[])
             and exists (select 1 from public.exam_papers p where p.exam_id = report_remarks.exam_id and p.class_id = report_remarks.class_id)));
alter policy co_scholastic_grades_no_parent on public.co_scholastic_grades
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or (student_id = any ((select public.guardian_record_student_ids())::uuid[])
             and exists (select 1 from public.exam_papers p where p.exam_id = co_scholastic_grades.exam_id and p.class_id = co_scholastic_grades.class_id)));
alter policy co_scholastic_grades_readers on public.co_scholastic_grades
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator'])
         or (current_setting('app.current_role', true) = 'teacher' and class_id in (select unnest(teacher_own_class_ids())))
         or (current_setting('app.current_role', true) = 'parent'
             and student_id = any ((select public.guardian_record_student_ids())::uuid[])
             and exists (select 1 from public.exam_papers p where p.exam_id = co_scholastic_grades.exam_id and p.class_id = co_scholastic_grades.class_id)));

-- 2. Fees: what was paid on the child's dues (the dues themselves are open to a linked parent already), the fee names,
--    the receipts. The reminders stay as they were: none goes out for a child who has left.
alter policy payments_no_parent on public.payments
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or exists (select 1 from public.fees_ledger l
                     where l.school_id = payments.school_id and l.fee_id = payments.fee_id
                       and l.student_id = any ((select public.guardian_record_student_ids())::uuid[])));
alter policy payments_finance_read on public.payments
  using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin'])
         or (current_setting('app.current_role', true) = 'parent'
             and exists (select 1 from public.fees_ledger l
                          where l.school_id = payments.school_id and l.fee_id = payments.fee_id
                            and l.student_id = any ((select public.guardian_record_student_ids())::uuid[]))));
alter policy fee_heads_no_parent on public.fee_heads
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or cardinality((select public.guardian_record_student_ids())::uuid[]) > 0);
alter policy fee_heads_finance_read on public.fee_heads
  using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin'])
         or (current_setting('app.current_role', true) = 'parent' and cardinality((select public.guardian_record_student_ids())::uuid[]) > 0));
alter policy receipts_no_parent on public.receipts
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or student_id = any ((select public.guardian_record_student_ids())::uuid[])
         or exists (select 1 from public.payments p where p.school_id = receipts.school_id and p.receipt_id = receipts.receipt_id));
alter policy receipts_finance on public.receipts
  using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin'])
         or (current_setting('app.current_role', true) = 'parent'
             and (student_id = any ((select public.guardian_record_student_ids())::uuid[])
                  or exists (select 1 from public.payments p where p.school_id = receipts.school_id and p.receipt_id = receipts.receipt_id))));

-- What is kept for the child (C697), as one total: the same function, for a child who has left too.
create or replace function public.family_fee_advance(p_student uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(public.receipt_money_left(r.school_id, r.receipt_id)), 0)::bigint
    from public.students s
    join public.receipts r on r.school_id = s.school_id and r.holds_advance and r.reversed_at is null
                          and (r.family_id = s.family_id
                               or (r.student_id = s.student_id
                                   and (r.family_id is null
                                        or not exists (select 1 from public.students f where f.school_id = r.school_id and f.family_id = r.family_id))))
   where s.student_id = p_student
     and s.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and current_setting('app.current_role', true) = 'parent'
     and s.student_id = any ((select public.guardian_record_student_ids())::uuid[])
$$;

-- 3. Certificates: the requests already made and the certificates issued for them. A new request is still only for a
--    child on the roll (the write checks are untouched); after that the office gives it.
alter policy certificate_requests_no_parent on public.certificate_requests
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent' or student_id = any (public.guardian_record_student_ids()));
alter policy certificates_issued_no_parent on public.certificates_issued
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent' or (erased_at is null and student_id = any (public.guardian_record_student_ids())));
alter policy certificates_issued_office on public.certificates_issued
  using (current_setting('app.current_role', true) in ('principal', 'school_admin')
         or (current_setting('app.current_role', true) = 'parent' and erased_at is null and student_id = any (public.guardian_record_student_ids())));
