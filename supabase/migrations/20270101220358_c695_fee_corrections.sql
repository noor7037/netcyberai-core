-- C695: a wrong fee is put right, with a reason and the principal's approval.
--
--   1. fee_corrections: what a due was, what it becomes, why, who proposed it and who approved it. A row is written
--      once; the only later changes are the decision, once, and the moment it was applied.
--   2. The amounts of a due change only by an approved correction. Until now the database let the finance roles
--      change any due's amount with no record (no screen did it). Who a due is for, what for and its date never change.
--   3. Two structures of a class may begin on the same date: the one saved last is the one in force, so a structure
--      saved with a mistake is replaced from the day it began. Nothing is overwritten: both versions stay.
--   4. A reminder is held while the school still has to check a payment the family reported.

-- 1.
create table fee_corrections (
  correction_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (school_id),
  batch_id uuid not null, -- the corrections proposed together, decided together
  fee_id uuid not null,
  kind text not null check (kind in ('cancel', 'amount', 'recalculate')),
  gross_before bigint not null check (gross_before >= 0),
  concession_before bigint not null check (concession_before >= 0),
  net_before bigint not null check (net_before >= 0),
  gross_after bigint not null check (gross_after >= 0),
  concession_after bigint not null check (concession_after >= 0),
  net_after bigint not null check (net_after >= 0),
  detail_after jsonb not null default '[]'::jsonb check (jsonb_typeof(detail_after) = 'array'),
  structure_after uuid,
  reason text not null check (char_length(btrim(reason)) between 1 and 300),
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'rejected')),
  proposed_by uuid not null,
  created_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  applied_at timestamptz,
  unique (school_id, correction_id),
  foreign key (school_id, fee_id) references fees_ledger (school_id, fee_id),
  foreign key (school_id, structure_after) references fee_structures (school_id, structure_id),
  foreign key (school_id, proposed_by) references users (school_id, user_id),
  foreign key (school_id, decided_by) references users (school_id, user_id),
  check (gross_before - concession_before = net_before and gross_after - concession_after = net_after),
  check (kind <> 'cancel' or net_after = 0),
  check ((status = 'proposed') = (decided_by is null) and (decided_by is null) = (decided_at is null)),
  check (applied_at is null or status = 'approved')
);
create index idx_fee_corrections_school on fee_corrections (school_id, created_at desc);
create index idx_fee_corrections_fee on fee_corrections (school_id, fee_id);
create index idx_fee_corrections_batch on fee_corrections (school_id, batch_id);
-- One correction of a due at a time.
create unique index fee_corrections_one_open_per_due on fee_corrections (fee_id) where status = 'proposed' or (status = 'approved' and applied_at is null);

revoke all on fee_corrections from public, anon, authenticated, service_role, app_user, nca_super;
grant select, insert, update on fee_corrections to app_user;
grant select on fee_corrections to nca_super;
alter table fee_corrections enable row level security;
alter table fee_corrections force row level security;
create policy fee_corrections_tenant_isolation on fee_corrections using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy fee_corrections_finance on fee_corrections as restrictive
  for all using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin']));
create policy fee_corrections_propose_as_self on fee_corrections as restrictive
  for insert with check (status = 'proposed' and applied_at is null and proposed_by = nullif(current_setting('app.current_user_id', true), '')::uuid);
create policy fee_corrections_no_parent on fee_corrections as restrictive
  for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

create function public.fee_corrections_fixed() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (new.correction_id, new.school_id, new.batch_id, new.fee_id, new.kind, new.gross_before, new.concession_before, new.net_before, new.gross_after, new.concession_after,
      new.net_after, new.detail_after, new.structure_after, new.reason, new.proposed_by, new.created_at)
     is distinct from (old.correction_id, old.school_id, old.batch_id, old.fee_id, old.kind, old.gross_before, old.concession_before, old.net_before, old.gross_after, old.concession_after,
      old.net_after, old.detail_after, old.structure_after, old.reason, old.proposed_by, old.created_at) then
    raise exception 'what a fee correction says is never changed' using errcode = '23514';
  end if;
  if new.status is distinct from old.status then
    if old.status <> 'proposed' then raise exception 'a fee correction is decided once' using errcode = '23514'; end if;
    if coalesce(current_setting('app.current_role', true), '') not in ('principal', 'school_admin')
       or new.decided_by is distinct from nullif(current_setting('app.current_user_id', true), '')::uuid then
      raise exception 'only the principal or the school admin decides a fee correction' using errcode = '42501';
    end if;
  elsif (new.decided_by, new.decided_at) is distinct from (old.decided_by, old.decided_at) then
    raise exception 'a fee correction is decided once' using errcode = '23514';
  end if;
  if new.applied_at is distinct from old.applied_at and (old.applied_at is not null or new.status <> 'approved') then
    raise exception 'a fee correction is applied once, after it is approved' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.fee_corrections_fixed() from public, anon, authenticated, service_role;
create trigger fee_corrections_fixed before update on fee_corrections for each row execute function public.fee_corrections_fixed();

-- 2. The app's roles only: a repair by the database's owner is a migration, reviewed as one.
create function public.fees_ledger_fixed() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  v_correction uuid;
  v_paid bigint;
begin
  if current_user not in ('app_user', 'nca_super') then return new; end if;
  if (new.fee_id, new.school_id, new.student_id, new.head_id, new.period_key, new.due_date, new.late_fee_for, new.currency, new.created_at)
     is distinct from (old.fee_id, old.school_id, old.student_id, old.head_id, old.period_key, old.due_date, old.late_fee_for, old.currency, old.created_at) then
    raise exception 'who a due is for, what for and its date are never changed' using errcode = '23514';
  end if;
  if (new.gross_minor, new.concession_minor, new.amount_minor, new.concession_detail, new.structure_id)
     is not distinct from (old.gross_minor, old.concession_minor, old.amount_minor, old.concession_detail, old.structure_id) then
    return new;
  end if;
  select c.correction_id into v_correction from fee_corrections c
   where c.school_id = new.school_id and c.fee_id = new.fee_id and c.status = 'approved' and c.applied_at is null
     and (c.gross_before, c.concession_before, c.net_before) = (old.gross_minor, old.concession_minor, old.amount_minor)
     and (c.gross_after, c.concession_after, c.net_after) = (new.gross_minor, new.concession_minor, new.amount_minor)
     and c.detail_after = new.concession_detail
     and new.structure_id is not distinct from coalesce(c.structure_after, old.structure_id);
  if v_correction is null then
    raise exception 'the amount of a due changes only by an approved correction' using errcode = '23514';
  end if;
  select coalesce(sum(p.amount_minor), 0) into v_paid from payments p where p.fee_id = new.fee_id;
  if v_paid > new.amount_minor then
    raise exception 'more than that is already paid on this due' using errcode = '23514';
  end if;
  new.status := fee_status_for(new.amount_minor, v_paid, new.due_date, (now() at time zone 'Asia/Kolkata')::date);
  update fee_corrections set applied_at = now() where correction_id = v_correction;
  return new;
end $$;
revoke all on function public.fees_ledger_fixed() from public, anon, authenticated, service_role;
create trigger fees_ledger_fixed before update on fees_ledger for each row execute function public.fees_ledger_fixed();

-- 3.
alter table fee_structures drop constraint fee_structures_one_version_per_date;
create index idx_fee_structures_in_force on fee_structures (school_id, class_id, academic_year, effective_from desc, created_at desc);

-- 4.
alter table fee_reminders drop constraint fee_reminders_held_reason_check;
alter table fee_reminders add constraint fee_reminders_held_reason_check
  check (held_reason is null or held_reason in ('promise', 'hardship', 'no_email', 'no_consent', 'one_a_day', 'being_checked'));
