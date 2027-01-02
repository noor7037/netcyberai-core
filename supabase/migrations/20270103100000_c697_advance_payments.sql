-- C697: a family may pay ahead, and the money is used for the next fees by itself.
--
--   An advance is not a second kind of money: it is the part of a receipt that no payment has used yet. Money is counted
--   as collected once, on the day its receipt was written, and using it later adds payments to that same receipt.
--   1. receipts.holds_advance: this receipt may be larger than its payments (taken ahead, or freed by a fee correction).
--      Every other receipt must still equal its payments exactly (reconcile, src/lib/fees/payments.ts).
--   2. fee_advance_returns: an advance given back to the family. A wrong entry is undone once, never changed or deleted.
--   3. The database never lets a receipt's payments and returns pass what was received.
--   4. family_fee_advance(): a parent is told how much is kept for their own child, as one total and nothing else.

-- 1.
alter table receipts add column holds_advance boolean not null default false;
create index idx_receipts_holding_advance on receipts (school_id, student_id) where holds_advance and reversed_at is null;

-- 2.
create table fee_advance_returns (
  return_id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (school_id),
  receipt_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  how text not null check (char_length(btrim(how)) between 1 and 300),
  returned_on date not null,
  recorded_by uuid not null,
  recorded_at timestamptz not null default now(),
  undone_by uuid, -- recorded by mistake: the money is still with the school
  undone_at timestamptz,
  foreign key (school_id, receipt_id) references receipts (school_id, receipt_id),
  foreign key (school_id, recorded_by) references users (school_id, user_id),
  foreign key (school_id, undone_by) references users (school_id, user_id),
  check ((undone_by is null) = (undone_at is null))
);
create index idx_fee_advance_returns_receipt on fee_advance_returns (school_id, receipt_id);
revoke all on fee_advance_returns from public, anon, authenticated, service_role, app_user, nca_super;
grant select, insert, update on fee_advance_returns to app_user;
grant select on fee_advance_returns to nca_super;
alter table fee_advance_returns enable row level security;
alter table fee_advance_returns force row level security;
create policy fee_advance_returns_tenant_isolation on fee_advance_returns using (school_id = (current_setting('app.current_tenant_id', true))::uuid);
create policy fee_advance_returns_finance on fee_advance_returns as restrictive
  for all using (current_setting('app.current_role', true) = any (array['accountant', 'school_admin', 'principal', 'super_admin']));
create policy fee_advance_returns_as_self on fee_advance_returns as restrictive
  for insert with check (recorded_by = nullif(current_setting('app.current_user_id', true), '')::uuid
                         and undone_at is null
                         and current_setting('app.current_role', true) = any (array['school_admin', 'principal']));
create policy fee_advance_returns_office_undoes on fee_advance_returns as restrictive
  for update using (current_setting('app.current_role', true) = any (array['school_admin', 'principal']));
create policy fee_advance_returns_no_parent on fee_advance_returns as restrictive
  for all using (coalesce(current_setting('app.current_role', true), '') <> 'parent') with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

create function public.fee_advance_returns_fixed() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if (new.return_id, new.school_id, new.receipt_id, new.amount_minor, new.how, new.returned_on, new.recorded_by, new.recorded_at)
     is distinct from (old.return_id, old.school_id, old.receipt_id, old.amount_minor, old.how, old.returned_on, old.recorded_by, old.recorded_at)
     or old.undone_at is not null then
    raise exception 'money given back is undone once, never changed' using errcode = '23514';
  end if;
  if new.undone_at is not null and new.undone_by is distinct from nullif(current_setting('app.current_user_id', true), '')::uuid then
    raise exception 'money given back is undone by the person signed in' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.fee_advance_returns_fixed() from public, anon, authenticated, service_role;
create trigger fee_advance_returns_fixed before update on fee_advance_returns for each row execute function public.fee_advance_returns_fixed();

-- 3.
create function public.receipt_money_left(p_school uuid, p_receipt uuid) returns bigint
language sql stable set search_path = public, pg_temp as $$
  select case when r.reversed_at is not null then 0
              else r.total_minor - coalesce((select sum(p.amount_minor) from payments p where p.school_id = r.school_id and p.receipt_id = r.receipt_id), 0)
                                 - coalesce((select sum(b.amount_minor) from fee_advance_returns b where b.school_id = r.school_id and b.receipt_id = r.receipt_id and b.undone_at is null), 0) end::bigint
    from receipts r where r.school_id = p_school and r.receipt_id = p_receipt
$$;
revoke all on function public.receipt_money_left(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.receipt_money_left(uuid, uuid) to app_user, nca_super;

create function public.receipt_never_overspent() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.receipt_id is null then return new; end if;
  perform 1 from receipts r where r.school_id = new.school_id and r.receipt_id = new.receipt_id for update;
  if new.amount_minor > 0 and new.amount_minor > coalesce(receipt_money_left(new.school_id, new.receipt_id), 0) then
    raise exception 'a receipt cannot pay or give back more than was received on it' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.receipt_never_overspent() from public, anon, authenticated, service_role;
create trigger payments_receipt_never_overspent before insert on payments for each row execute function public.receipt_never_overspent();
create trigger fee_advance_returns_never_overspent before insert on fee_advance_returns for each row execute function public.receipt_never_overspent();

create or replace function receipts_only_reversal_changes() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin
  if old.reversed_at is not null then raise exception 'a reversed receipt is not changed again' using errcode = '23514'; end if;
  if (new.receipt_no, new.student_id, new.family_id, new.total_minor, new.currency, new.method, new.reference, new.allocation, new.client_ref, new.issued_by, new.issued_at)
     is distinct from (old.receipt_no, old.student_id, old.family_id, old.total_minor, old.currency, old.method, old.reference, old.allocation, old.client_ref, old.issued_by, old.issued_at) then
    raise exception 'a receipt is not changed after it is issued' using errcode = '23514';
  end if;
  if old.holds_advance and not new.holds_advance then raise exception 'a receipt that held an advance is always marked so' using errcode = '23514'; end if;
  if new.reversed_at is not null and exists (select 1 from fee_advance_returns b where b.school_id = new.school_id and b.receipt_id = new.receipt_id and b.undone_at is null) then
    raise exception 'part of this receipt was given back to the family, so it cannot be reversed' using errcode = '23514';
  end if;
  return new;
end $$;

-- 4. A family receipt is kept for every child of that family, or, once no child is in that family any more, for the child
-- it was written for; a receipt of one child only for that child (SERVES in src/lib/fees/advances.ts). The parent's own
-- rules would hide a brother's payments on a family receipt and so show too much left, which is why this is one total.
create function public.family_fee_advance(p_student uuid) returns bigint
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
     and s.student_id = any ((select public.guardian_student_ids())::uuid[])
$$;
revoke all on function public.family_fee_advance(uuid) from public, anon, authenticated, service_role;
grant execute on function public.family_fee_advance(uuid) to app_user;
