-- C724: every school has its rules for how long records are kept. They were written once, for the schools that existed
-- on 22 September 2026; a school made since then had none, so its Compliance page listed nothing and could save nothing.
-- Four places in the app make a school, so the database gives the rules itself, whichever one it was.
--
-- A rule is the school's own written setting. Nothing in the product deletes a record because of it.

-- The eight rules a school starts with. null = kept for good. A rule the school already has is left as it is.
create or replace function public.give_retention_rules(p_school uuid) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into retention_policy (school_id, category, retention_years)
  select p_school, c.category::retention_category, c.years
    from (values ('financial', null::numeric), ('academic_record', 7), ('attendance', 3), ('communication_log', 2),
                 ('audit_trail', null), ('capture_document', 5), ('pulse_message', 1), ('consent_record', null)) c(category, years)
  on conflict (school_id, category) do nothing
$$;
revoke all on function public.give_retention_rules(uuid) from public, anon, authenticated, service_role;

create or replace function public.retention_rules_on_school() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform give_retention_rules(new.school_id);
  return new;
end $$;
revoke all on function public.retention_rules_on_school() from public, anon, authenticated, service_role;
drop trigger if exists schools_retention_rules on public.schools;
create trigger schools_retention_rules after insert on public.schools for each row execute function public.retention_rules_on_school();

-- Every school that is here already.
do $$ declare r record; begin
  for r in select school_id from schools loop
    perform give_retention_rules(r.school_id);
  end loop;
end $$;

-- The first schools' notes were written for the people building the product ("once Prompt H exists") and were shown to
-- the school. The page now explains each kind of record itself, in the reader's language; a note is the school's own.
update public.retention_policy set notes = null where updated_by is null and notes is not null;
