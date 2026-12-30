-- C679: a fair second test (found in the pilot's practice run, 30 Dec 2026).
--
-- 1. The second test's answers close three days after the group's last day, so a final result cannot be changed and a
--    child who never sits the test cannot hold it up. The first test's rule (C668) is unchanged.
-- 2. A group is stopped only until then: stopping it later would take a final result off the record.
-- 3. family.chapter_in_second_test(chapter): whether any running group is testing on this chapter, so the family app can
--    leave out the questions kept for second tests. Yes or no only: never a school, a group, a child or a question.

create or replace function public.improvement_answers_rules() returns trigger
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
  if new.test = 'end' and today > g.ends_on + 3 then
    raise exception 'the second test is closed' using errcode = 'check_violation';
  end if;
  new.entered_at := now();
  return new;
end $$;
revoke all on function public.improvement_answers_rules() from public, anon, authenticated, service_role;

create function public.improvement_groups_stop_rule() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (now() at time zone 'Asia/Kolkata')::date > old.ends_on + 3 or old.stopped_at is not null then
    raise exception 'the group has ended' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.improvement_groups_stop_rule() from public, anon, authenticated, service_role;
create trigger improvement_groups_stop_rule before update of stopped_at, stopped_by on public.improvement_groups
  for each row execute function public.improvement_groups_stop_rule();

create function family.chapter_in_second_test(p_chapter text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.improvement_groups g
     where g.stopped_at is null
       and g.ends_on + 3 >= (now() at time zone 'Asia/Kolkata')::date
       and g.chapters @> pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('key', p_chapter))
  )
$$;
revoke all on function family.chapter_in_second_test(text) from public, anon, authenticated, service_role;
grant execute on function family.chapter_in_second_test(text) to family_app;
