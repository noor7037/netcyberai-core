-- C696: a fee is charged only to the children who owe it.
--
--   1. fee_head_students: the children who use an optional head (transport, hostel). Until now every child of the class
--      was charged for it. A row is one child on one head from a month to a month; it is ended, never deleted.
--   2. students.joined_on: the day a child joined this school. Empty means "already here": an admission fee is only for
--      a child who has just joined, and a child who joins in September does not owe April to August.
--   3. Children already charged for an optional head stay on it, so no school's next bill changes without a decision.

-- 1.
create table fee_head_students (
  use_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (school_id),
  head_id uuid not null,
  student_id uuid not null,
  from_month date not null check (extract(day from from_month) = 1),
  to_month date check (to_month is null or extract(day from to_month) = 1), -- the last month charged; empty: still using it
  added_by uuid, -- empty for the rows this migration makes
  created_at timestamptz not null default now(),
  ended_by uuid,
  ended_at timestamptz,
  foreign key (school_id, head_id) references fee_heads (school_id, head_id),
  foreign key (school_id, student_id) references students (school_id, student_id),
  foreign key (school_id, added_by) references users (school_id, user_id),
  foreign key (school_id, ended_by) references users (school_id, user_id),
  check ((to_month is null) = (ended_at is null))
);
create unique index fee_head_students_one_open on fee_head_students (head_id, student_id) where to_month is null;
create index idx_fee_head_students_school on fee_head_students (school_id, head_id);
create index idx_fee_head_students_student on fee_head_students (school_id, student_id);

revoke all on fee_head_students from public, anon, authenticated, service_role, app_user, nca_super;
grant select, insert, update on fee_head_students to app_user;
alter table fee_head_students enable row level security;
alter table fee_head_students force row level security;
create policy fee_head_students_tenant_isolation on fee_head_students using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy fee_head_students_finance on fee_head_students as restrictive
  for all using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin']));
create policy fee_head_students_as_self on fee_head_students as restrictive
  for insert with check (added_by = nullif(current_setting('app.current_user_id', true), '')::uuid and to_month is null);
create policy fee_head_students_no_parent on fee_head_students as restrictive
  for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

-- A row may only be ended, once. A to_month before from_month means the child was never charged by it (a mistake).
create function public.fee_head_students_fixed() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (new.use_id, new.school_id, new.head_id, new.student_id, new.from_month, new.added_by, new.created_at)
     is distinct from (old.use_id, old.school_id, old.head_id, old.student_id, old.from_month, old.added_by, old.created_at)
     or old.to_month is not null then
    raise exception 'who uses a fee head is ended once, never changed' using errcode = '23514';
  end if;
  if new.to_month is not null and new.ended_by is distinct from nullif(current_setting('app.current_user_id', true), '')::uuid then
    raise exception 'a fee head is ended by the person signed in' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.fee_head_students_fixed() from public, anon, authenticated, service_role;
create trigger fee_head_students_fixed before update on fee_head_students for each row execute function public.fee_head_students_fixed();

-- 3.
-- From the month of the earliest line: a monthly line names its month; for the others the due date is at most two months
-- after the month they were raised for.
insert into fee_head_students (school_id, head_id, student_id, from_month)
select l.school_id, l.head_id, l.student_id,
       min(case when l.period_key ~ '^\d{4}-(0[1-9]|1[0-2])$' then to_date(l.period_key || '-01', 'YYYY-MM-DD')
                else (date_trunc('month', l.due_date) - interval '2 months')::date end)
  from fees_ledger l join fee_heads h on h.school_id = l.school_id and h.head_id = l.head_id
 where not h.is_mandatory and l.gross_minor > 0 -- a fee a concession covers in full still says the child uses it
 group by l.school_id, l.head_id, l.student_id;

-- 2. The office's, as the leaving date is.
alter table students add column joined_on date;
create function public.students_joined_on_office_only() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if current_user = 'app_user' and new.joined_on is not null
     and (tg_op = 'INSERT' or new.joined_on is distinct from old.joined_on)
     and coalesce(current_setting('app.current_role', true), '') not in ('principal', 'school_admin', 'super_admin') then
    raise exception 'only the principal or the school admin sets the joining date' using errcode = '42501';
  end if;
  if current_user = 'app_user' and tg_op = 'UPDATE' and new.joined_on is null and old.joined_on is not null
     and coalesce(current_setting('app.current_role', true), '') not in ('principal', 'school_admin', 'super_admin') then
    raise exception 'only the principal or the school admin sets the joining date' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.students_joined_on_office_only() from public, anon, authenticated, service_role;
create trigger students_joined_on_office_only before insert or update of joined_on on students for each row execute function public.students_joined_on_office_only();

-- The accountant raises dues but cannot read a waiting child's record (the consent gate), so the joining date comes the
-- way the billing fields do (fee_billing_students, C162).
create function public.fee_student_joined() returns table (student_id uuid, joined_on date)
language sql stable security definer set search_path = '' as $$
  select s.student_id, s.joined_on from public.students s
   where s.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and s.joined_on is not null
     and current_setting('app.current_role', true) in ('principal', 'school_admin', 'accountant')
$$;
revoke all on function public.fee_student_joined() from public, anon, authenticated, service_role;
grant execute on function public.fee_student_joined() to app_user;
