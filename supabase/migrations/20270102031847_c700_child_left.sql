-- C700: the office marks a child as left, and brings back a child who returns.
--
-- Until now only a promotion could do it (C-W21-M2), so a child who left in the middle of the year stayed on every list.
-- student_departures: one row each time the office says a child has left: the last day, why (one of six, no free text),
-- and where the child stood (class, roll number, status). A child who comes back closes the row; it is never changed or
-- deleted. The status and the date on the child's own record stay the office's, as before (C142, C-W21-M2).

create table student_departures (
  departure_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (school_id),
  student_id uuid not null,
  left_on date not null,
  reason text not null check (reason in ('another_school', 'finished', 'moved_away', 'fees', 'stopped_coming', 'other')),
  from_status student_status not null check (from_status in ('active', 'pending_consent')),
  from_class_id uuid,
  from_roll_no text,
  recorded_by uuid not null,
  recorded_at timestamptz not null default now(),
  back_by uuid, -- the child is on the roll again: a mistake put right, or a child who returned
  back_at timestamptz,
  foreign key (school_id, student_id) references students (school_id, student_id),
  foreign key (school_id, from_class_id) references classes (school_id, class_id),
  foreign key (school_id, recorded_by) references users (school_id, user_id),
  foreign key (school_id, back_by) references users (school_id, user_id),
  check ((back_by is null) = (back_at is null))
);
create unique index student_departures_one_open on student_departures (student_id) where back_at is null;
create index idx_student_departures_student on student_departures (school_id, student_id);
create index idx_student_departures_class on student_departures (school_id, from_class_id) where from_class_id is not null;

revoke all on student_departures from public, anon, authenticated, service_role, app_user, nca_super;
grant select, insert, update on student_departures to app_user;
grant select on student_departures to nca_super;
alter table student_departures enable row level security;
alter table student_departures force row level security;
create policy student_departures_tenant_isolation on student_departures using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy student_departures_office on student_departures as restrictive
  for all using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'super_admin']));
create policy student_departures_as_self on student_departures as restrictive
  for insert with check (recorded_by = nullif(current_setting('app.current_user_id', true), '')::uuid and back_at is null);
create policy student_departures_no_parent on student_departures as restrictive
  for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

create function public.student_departures_fixed() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (new.departure_id, new.school_id, new.student_id, new.left_on, new.reason, new.from_status, new.from_class_id, new.from_roll_no, new.recorded_by, new.recorded_at)
     is distinct from (old.departure_id, old.school_id, old.student_id, old.left_on, old.reason, old.from_status, old.from_class_id, old.from_roll_no, old.recorded_by, old.recorded_at)
     or old.back_at is not null then
    raise exception 'the record of a child leaving is closed once, never changed' using errcode = '23514';
  end if;
  if new.back_at is not null and new.back_by is distinct from nullif(current_setting('app.current_user_id', true), '')::uuid then
    raise exception 'a child is brought back by the person signed in' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.student_departures_fixed() from public, anon, authenticated, service_role;
create trigger student_departures_fixed before update on student_departures for each row execute function public.student_departures_fixed();

-- The days between a child's last day and the day they came back: no mark is asked for, and no month wholly inside is
-- billed. Teachers and the accountant cannot read why a child left, so the dates alone come through these two.
create function public.student_away_on(p_student uuid, p_day date) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(current_setting('app.current_role', true), '') <> 'parent' and exists (
    select 1 from public.student_departures d
     where d.student_id = p_student
       -- The platform's own reads name their school themselves and carry no tenant.
       and (d.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid or current_setting('role', true) = 'nca_super')
       and d.back_at is not null and d.left_on < p_day and (d.back_at at time zone 'Asia/Kolkata')::date > p_day)
$$;
revoke all on function public.student_away_on(uuid, date) from public, anon, authenticated, service_role;
grant execute on function public.student_away_on(uuid, date) to app_user, nca_super;

create function public.fee_student_departures() returns table (student_id uuid, left_on date, back_on date)
language sql stable security definer set search_path = '' as $$
  select d.student_id, d.left_on, (d.back_at at time zone 'Asia/Kolkata')::date from public.student_departures d
   where d.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and current_setting('app.current_role', true) in ('principal', 'school_admin', 'accountant')
$$;
revoke all on function public.fee_student_departures() from public, anon, authenticated, service_role;
grant execute on function public.fee_student_departures() to app_user;
