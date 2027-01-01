-- C689 (slice 8 of the whole-product audit): one parent app. In the TopperRoot app a guardian tells the school about a
-- child's leave, raises a complaint and answers an event invitation; an old parent login moves itself to the app.
--
-- As with the Daily Pulse answer (C336), the guardian's own session holds no write on a school table. Each step is one
-- definer function that checks, in the database: a guardian's session, the guardian's own active child
-- (guardian_student_ids), and that the school has that part switched on. It leaves an audit row of ids only.

-- 1. Leave told by a guardian. Days and one of three reasons: no free text, so nothing private about a child is kept.
--    Telling is not marking: the teacher still takes attendance and sees the note beside the child's name.
create table public.student_leave_notes (
  leave_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(school_id),
  student_id uuid not null,
  parent_id uuid not null,
  from_day date not null,
  to_day date not null,
  reason text not null check (reason in ('sick', 'family', 'other')),
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  foreign key (school_id, student_id) references public.students(school_id, student_id),
  foreign key (school_id, parent_id) references public.parents(school_id, parent_id),
  check (to_day >= from_day and to_day - from_day <= 30)
);
create index idx_student_leave_notes on public.student_leave_notes (school_id, student_id, from_day) where withdrawn_at is null;
create index idx_student_leave_notes_parent on public.student_leave_notes (school_id, parent_id);
revoke all on public.student_leave_notes from public, anon, authenticated, service_role, nca_super;
grant select on public.student_leave_notes to app_user;
alter table public.student_leave_notes enable row level security;
alter table public.student_leave_notes force row level security;
create policy student_leave_notes_tenant_isolation on public.student_leave_notes
  using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
-- Read by those who take or correct attendance: the office, and a teacher for the children they teach.
create policy student_leave_notes_staff on public.student_leave_notes as restrictive for all using (
  current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'super_admin'])
  or (current_setting('app.current_role', true) = 'teacher' and student_id in (select unnest(public.teacher_own_student_ids())))
);
create policy student_leave_notes_no_parent on public.student_leave_notes as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

-- The guardian this session is for, or null. The school's own part must be switched on, as the office switches it, and
-- the school must be able to act on what it is told: not paused, read-only or past its days of grace.
create function public.guardian_self(p_module text) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.parent_id
    from public.parents p
    join public.school_module_entitlements e on e.school_id = p.school_id and e.module_id = p_module and e.enabled
   where coalesce(current_setting('app.current_role', true), '') = 'parent'
     and p.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and p.parent_id = nullif(current_setting('app.current_user_id', true), '')::uuid
     and p.merged_into is null
     and not exists (select 1 from public.school_entitlements h where h.school_id = p.school_id
                        and (h.access_mode in ('read_only', 'suspended') or (h.access_mode = 'grace' and h.grace_ends_at <= now())))
$$;
revoke all on function public.guardian_self(text) from public, anon, authenticated, service_role;
-- The app asks it too, to draw only what this school has switched on; it says nothing but the caller's own id.
grant execute on function public.guardian_self(text) to app_user;

create function public.guardian_leave_tell(p_student_id uuid, p_from date, p_to date, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.guardian_self('attendance');
  school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  made uuid;
begin
  if coalesce(current_setting('app.current_role', true), '') <> 'parent' then
    raise exception 'only a guardian tells the school about leave' using errcode = '42501';
  end if;
  if me is null or p_student_id is null or not (p_student_id = any (public.guardian_student_ids())) then
    return 'not_found';
  end if;
  if p_reason is null or p_reason not in ('sick', 'family', 'other') or p_from is null or p_to is null
     or p_from < today or p_from > today + 60 or p_to < p_from or p_to - p_from > 30 then
    return 'bad_days';
  end if;
  -- Two taps, or both guardians at once: one note for a day.
  perform pg_advisory_xact_lock(hashtext('leave:' || school || ':' || p_student_id));
  if exists (select 1 from public.student_leave_notes n
              where n.school_id = school and n.student_id = p_student_id and n.withdrawn_at is null
                and n.from_day <= p_to and n.to_day >= p_from) then
    return 'already';
  end if;
  insert into public.student_leave_notes (school_id, student_id, parent_id, from_day, to_day, reason)
  values (school, p_student_id, me, p_from, p_to, p_reason) returning leave_id into made;
  insert into public.audit_log (school_id, actor_user_id, actor_role, event_action, target_type, target_id, after_state)
  values (school, null, 'parent', 'student_leave.told', 'student_leave_notes', made::text, jsonb_build_object('student_id', p_student_id, 'parent_id', me));
  return 'recorded';
end $$;

create function public.guardian_leave_withdraw(p_leave_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.guardian_self('attendance');
  school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  done uuid;
begin
  if coalesce(current_setting('app.current_role', true), '') <> 'parent' then
    raise exception 'only a guardian takes back their own leave note' using errcode = '42501';
  end if;
  update public.student_leave_notes n set withdrawn_at = now()
   where n.leave_id = p_leave_id and n.school_id = school and n.parent_id = me and n.withdrawn_at is null
     and n.student_id = any (public.guardian_student_ids())
     and n.to_day >= (now() at time zone 'Asia/Kolkata')::date
  returning n.leave_id into done;
  if done is null then
    return 'not_found';
  end if;
  insert into public.audit_log (school_id, actor_user_id, actor_role, event_action, target_type, target_id, after_state)
  values (school, null, 'parent', 'student_leave.withdrawn', 'student_leave_notes', done::text, jsonb_build_object('parent_id', me));
  return 'withdrawn';
end $$;

-- This guardian's own notes for one child that are not over.
create function public.guardian_leave_notes(p_student_id uuid)
returns table (leave_id uuid, from_day date, to_day date, reason text)
language sql stable security definer set search_path = '' as $$
  select n.leave_id, n.from_day, n.to_day, n.reason
    from public.student_leave_notes n
   where n.parent_id = public.guardian_self('attendance')
     and n.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and n.student_id = p_student_id and p_student_id = any (public.guardian_student_ids())
     and n.withdrawn_at is null and n.to_day >= (now() at time zone 'Asia/Kolkata')::date
   order by n.from_day
$$;

-- 2. A complaint from the app. Nobody of the school made it, so created_by is empty for these and only these. It goes to
--    the principal, or to a school admin where there is no principal; the office's own rules decide everything after.
alter table public.complaints alter column created_by drop not null;
alter table public.complaints drop constraint complaints_source_check;
alter table public.complaints add constraint complaints_source_check check (source in ('thread', 'office', 'family'));
alter table public.complaints add constraint complaints_made_by check ((source = 'family') = (created_by is null));

create function public.guardian_complaint_open(p_student_id uuid, p_summary text)
returns table (result text, complaint_id uuid, due_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.guardian_self('complaints');
  school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
  words text := btrim(coalesce(p_summary, ''));
  owner uuid;
  made uuid;
  due timestamptz := now() + interval '48 hours';
  sent record;
begin
  if coalesce(current_setting('app.current_role', true), '') <> 'parent' then
    raise exception 'only a guardian raises a complaint here' using errcode = '42501';
  end if;
  if me is null or p_student_id is null or not (p_student_id = any (public.guardian_student_ids())) then
    return query select 'not_found'::text, null::uuid, null::timestamptz;
    return;
  end if;
  if char_length(words) not between 1 and 600 then
    return query select 'words'::text, null::uuid, null::timestamptz;
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('complaint:' || school || ':' || me));
  -- Sent twice by a second tap, or more than the office could answer one by one.
  -- The one already sent is named, so that the app sets its reminder again if the first try lost it.
  select c.complaint_id, c.due_at into sent from public.complaints c
   where c.school_id = school and c.parent_id = me and c.source = 'family' and c.status = 'open' and c.summary = words limit 1;
  if found then
    return query select 'already'::text, sent.complaint_id, sent.due_at;
    return;
  end if;
  if (select count(*) from public.complaints c where c.school_id = school and c.parent_id = me and c.source = 'family' and c.status = 'open') >= 3 then
    return query select 'too_many'::text, null::uuid, null::timestamptz;
    return;
  end if;
  select u.user_id into owner from public.users u
   where u.school_id = school and u.is_active and u.role::text in ('principal', 'school_admin')
   order by (u.role::text = 'principal') desc, u.created_at, u.user_id limit 1;
  if owner is null then
    return query select 'not_found'::text, null::uuid, null::timestamptz;
    return;
  end if;
  insert into public.complaints as c (school_id, parent_id, student_id, source, summary, owner_id, due_at, created_by)
  values (school, me, p_student_id, 'family', words, owner, due, null) returning c.complaint_id into made;
  insert into public.complaint_events (school_id, complaint_id, kind) values (school, made, 'opened');
  insert into public.audit_log (school_id, actor_user_id, actor_role, event_action, target_type, target_id, after_state)
  values (school, null, 'parent', 'complaint.opened', 'complaints', made::text, jsonb_build_object('source', 'family', 'student_id', p_student_id, 'parent_id', me));
  return query select 'recorded'::text, made, due;
end $$;

-- What this guardian raised from the app about one child: their own words, whether it is open, and the note it was closed
-- with, which is written for the parent. Never who owns it, and never the school's own notes.
create function public.guardian_complaints(p_student_id uuid)
returns table (complaint_id uuid, summary text, status text, opened_on date, closed_on date, closing_note text)
language sql stable security definer set search_path = '' as $$
  select c.complaint_id, c.summary, c.status, (c.created_at at time zone 'Asia/Kolkata')::date, (c.closed_at at time zone 'Asia/Kolkata')::date, c.closing_note
    from public.complaints c
   where c.parent_id = public.guardian_self('complaints')
     and c.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
     and c.student_id = p_student_id and p_student_id = any (public.guardian_student_ids())
     and c.source = 'family'
   order by (c.status = 'open') desc, c.created_at desc limit 5
$$;

-- 3. Coming or not: one answer a guardian and event, the newest kept, as the WhatsApp reply is.
create function public.guardian_event_answer(p_event_id uuid, p_student_id uuid, p_answer text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.guardian_self('events');
  school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
begin
  if coalesce(current_setting('app.current_role', true), '') <> 'parent' then
    raise exception 'only a guardian answers an invitation' using errcode = '42501';
  end if;
  if p_answer is null or p_answer not in ('yes', 'no') then
    raise exception 'an answer is yes or no' using errcode = '22023';
  end if;
  -- An event this guardian's own child's class, or the whole school, was invited to, and that is still to come.
  if me is null or not exists (
    select 1 from public.school_events e join public.students s on s.school_id = e.school_id
     where e.school_id = school and e.event_id = p_event_id and e.status = 'invited'
       and e.held_on >= (now() at time zone 'Asia/Kolkata')::date
       and s.student_id = p_student_id and s.student_id = any (public.guardian_student_ids())
       and (cardinality(e.class_ids) = 0 or s.class_id = any (e.class_ids))) then
    return 'not_found';
  end if;
  insert into public.event_replies (school_id, event_id, parent_id, answer, replied_at) values (school, p_event_id, me, p_answer, now())
  on conflict (event_id, parent_id) do update set answer = excluded.answer, replied_at = excluded.replied_at
   where public.event_replies.replied_at <= excluded.replied_at;
  return 'recorded';
end $$;

create function public.guardian_event_answers() returns table (event_id uuid, answer text)
language sql stable security definer set search_path = '' as $$
  select r.event_id, r.answer from public.event_replies r
   where r.parent_id = public.guardian_self('events')
     and r.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
$$;

-- 4. An old parent login moves itself: it makes the connect code the office would make, for its own guardian only, good
--    for one day. Never from the app's own guardian session (that one has an account), and never for anybody else.
create function public.parent_own_connect_code(p_code_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := nullif(current_setting('app.current_user_id', true), '')::uuid;
  school uuid := nullif(current_setting('app.current_tenant_id', true), '')::uuid;
begin
  if coalesce(current_setting('app.current_role', true), '') <> 'parent' or me is null or school is null
     or nullif(current_setting('app.current_account_id', true), '') is not null then
    raise exception 'only a parent''s own login moves itself' using errcode = '42501';
  end if;
  if not exists (select 1 from public.users u where u.user_id = me and u.school_id = school and u.role = 'parent' and u.is_active)
     or not exists (select 1 from public.parents p where p.parent_id = me and p.school_id = school and p.merged_into is null) then
    return false;
  end if;
  update public.family_connect_codes c set expires_at = now()
   where c.school_id = school and c.parent_id = me and c.used_at is null and c.expires_at > now();
  insert into public.family_connect_codes (school_id, parent_id, code_hash, expires_at, created_by)
  values (school, me, p_code_hash, now() + interval '1 day', me);
  insert into public.audit_log (school_id, actor_user_id, actor_role, event_action, target_type, target_id, after_state)
  values (school, me, 'parent', 'family.connect_code_own', 'parents', me::text, jsonb_build_object('by', 'parent_login'));
  return true;
end $$;

revoke all on function public.guardian_leave_tell(uuid, date, date, text), public.guardian_leave_withdraw(uuid), public.guardian_leave_notes(uuid),
  public.guardian_complaint_open(uuid, text), public.guardian_complaints(uuid), public.guardian_event_answer(uuid, uuid, text),
  public.guardian_event_answers(), public.parent_own_connect_code(text) from public, anon, authenticated, service_role;
grant execute on function public.guardian_leave_tell(uuid, date, date, text), public.guardian_leave_withdraw(uuid), public.guardian_leave_notes(uuid),
  public.guardian_complaint_open(uuid, text), public.guardian_complaints(uuid), public.guardian_event_answer(uuid, uuid, text),
  public.guardian_event_answers(), public.parent_own_connect_code(text) to app_user;
