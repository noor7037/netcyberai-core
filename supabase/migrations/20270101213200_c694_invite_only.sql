-- C694: only invited families can open a new Family account.
--
--   1. control.family_invitations: the emails the founder invited in Control -> Family, and the day each one joined.
--   2. family.sign_in opens a NEW account only for an email that Control invited, or that a school recorded for a
--      child's guardian, or that the server itself vouches for (the app store's review address). An account that exists
--      always signs in. Anyone else gets 'not_invited', and only after the right code is typed: the answer tells a
--      stranger nothing about somebody else's email.
--   3. control.settings 'family.invite_only' is the switch. It is ON unless it is set to false, so a new database is
--      closed from its first day.

-- 1.
create table control.family_invitations (
  email text primary key check (email = lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  invited_by uuid not null,
  created_at timestamptz not null default now(),
  joined_at timestamptz
);
create index idx_family_invitations_created on control.family_invitations (created_at desc);
alter table control.family_invitations enable row level security;
alter table control.family_invitations force row level security;
revoke all on control.family_invitations from public, anon, authenticated, service_role, app_user, family_app;
grant select, insert, delete on control.family_invitations to nca_super;

-- A family that already has an account is shown as joined from the start; the platform role reads no family table itself.
create function control.family_invitation_joined() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select a.created_at into new.joined_at from family.accounts a where a.email = new.email;
  return new;
end $$;
revoke all on function control.family_invitation_joined() from public, anon, authenticated, service_role, app_user, family_app, nca_super;
create trigger family_invitation_joined before insert on control.family_invitations for each row execute function control.family_invitation_joined();

-- A parent who deletes the account is promised that everything of theirs is erased, so their email leaves this list too.
-- They can be invited again.
create function family.forget_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from control.family_invitations i where i.email = old.email;
  return null;
end $$;
revoke all on function family.forget_invitation() from public, anon, authenticated, service_role, app_user, family_app, nca_super;
create trigger forget_invitation after delete on family.accounts for each row execute function family.forget_invitation();

-- 2. A guardian's email is matched as the school typed it, without regard to capitals.
create index idx_parents_email_any_school on public.parents (lower(btrim(email))) where email is not null and merged_into is null;

create function family.sign_in(p_email text, p_email_key text, p_code_key text, p_known boolean)
returns table (outcome text, account_id uuid, token_version integer, is_new boolean)
language plpgsql security definer set search_path = '' as $$
declare
  r text;
  e text := lower(btrim(p_email));
begin
  r := family.redeem_code('sign_in', p_email_key, p_code_key);
  if r <> 'ok' then
    return query select r, null::uuid, null::integer, null::boolean;
    return;
  end if;
  if not exists (select 1 from family.accounts a where a.email = e)
     and not coalesce(p_known, false)
     and not exists (select 1 from control.settings s where s.key = 'family.invite_only' and s.value = 'false'::jsonb)
     and not exists (select 1 from control.family_invitations i where i.email = e)
     and not exists (select 1 from public.parents p where lower(btrim(p.email)) = e and p.email is not null and p.merged_into is null) then
    return query select 'not_invited'::text, null::uuid, null::integer, null::boolean;
    return;
  end if;
  update control.family_invitations i set joined_at = now() where i.email = e and i.joined_at is null;
  return query
    insert into family.accounts as a (email, last_sign_in_at) values (e, now())
    on conflict (email) do update set last_sign_in_at = now()
    returning 'ok'::text, a.account_id, a.token_version, (a.xmax = 0);
end $$;

-- The app that is live while this one is deployed calls the three-argument form: the same rule, nobody vouched for.
create or replace function family.sign_in(p_email text, p_email_key text, p_code_key text)
returns table (outcome text, account_id uuid, token_version integer, is_new boolean)
language sql security definer set search_path = '' as $$
  select s.outcome, s.account_id, s.token_version, s.is_new from family.sign_in(p_email, p_email_key, p_code_key, false) s
$$;

revoke all on function family.sign_in(text, text, text, boolean), family.sign_in(text, text, text) from public, anon, authenticated, service_role;
grant execute on function family.sign_in(text, text, text, boolean), family.sign_in(text, text, text) to family_app;
