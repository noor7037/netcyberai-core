-- C642 (independent audit, 17 Dec): an AI-assistant connection ends when the person's sign-in changes.
--
-- Before this, "sign out everywhere" and a password reset bumped the account's token_version but left every assistant
-- grant standing: mcp_grant_live() and mcp_family_grant_live() return the CURRENT token_version, and a refresh signed a
-- new access token with it, so a connected assistant carried on for up to its grant's days.
--
-- Now the database ends them itself, whichever path changed the sign-in:
--   public.users: token_version changes (sign out everywhere, a password reset, a login turned off) -> every staff grant
--     of the person ends, reason 'signed_out'.
--   family.accounts: token_version changes (sign out on every phone) -> reason 'signed_out'; pin_hash changes (the
--     parent PIN changed or reset) -> reason 'pin'. Every family grant of the account ends.
-- A signed-in password change keeps that session, so it does not bump token_version: the application ends the staff
-- grants itself, reason 'password' (src/lib/auth/db.ts endAssistantConnections). Removing a child or deleting a family
-- account already removes its grants (foreign key, on delete cascade).
--
-- The grant's revoked_at is set, so the connected-assistants lists show it gone, an access token is refused at its next
-- call and a refresh token is refused (the grant is not live). Grants, RLS and owners of the tables are unchanged.

alter table public.mcp_grants drop constraint mcp_grants_revoke_reason_check;
alter table public.mcp_grants add constraint mcp_grants_revoke_reason_check
  check (revoke_reason in ('person', 'office', 'refresh_reuse', 'code_reuse', 'signed_out', 'password'));

alter table public.mcp_family_grants drop constraint mcp_family_grants_revoke_reason_check;
alter table public.mcp_family_grants add constraint mcp_family_grants_revoke_reason_check
  check (revoke_reason in ('parent', 'refresh_reuse', 'code_reuse', 'signed_out', 'pin'));

create function public.mcp_end_staff_grants() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.mcp_grants
     set revoked_at = now(), revoke_reason = 'signed_out'
   where user_id = new.user_id and revoked_at is null;
  return null;
end;
$$;
revoke all on function public.mcp_end_staff_grants() from public, anon, authenticated, service_role;

create trigger users_end_assistant_grants
  after update of token_version on public.users
  for each row when (new.token_version is distinct from old.token_version)
  execute function public.mcp_end_staff_grants();

create function public.mcp_end_family_grants() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.mcp_family_grants
     set revoked_at = now(),
         revoke_reason = case when new.token_version is distinct from old.token_version then 'signed_out' else 'pin' end
   where account_id = new.account_id and revoked_at is null;
  return null;
end;
$$;
revoke all on function public.mcp_end_family_grants() from public, anon, authenticated, service_role;

create trigger accounts_end_assistant_grants
  after update of token_version, pin_hash on family.accounts
  for each row when (new.token_version is distinct from old.token_version or new.pin_hash is distinct from old.pin_hash)
  execute function public.mcp_end_family_grants();
