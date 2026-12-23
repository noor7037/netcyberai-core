-- Slice 2 (docs/46): an assistant connected over the staff MCP may DRAFT a change. A person approves it in the School
-- app. The draft is the in-app agent's own change request (C546): checked in a transaction that is always rolled back,
-- saved as 'ready' with its diff hash, made live only by a person through goLive.
--
--   mcp_grants.scope        'read' (Slice 1) or 'read draft'. Consent now grants both, unless the assistant asks
--                           for read only.
--   control.settings        'mcp.drafts' (off): drafting at all. 'mcp.loopback' (off): assistants that sign in
--                           through an address on the person's own computer (Gemini CLI). Such an address cannot
--                           prove which program it is.
--   agent_requests.channel  'app' or 'mcp', and the grant that drafted it, so the School app can say who drafted it.
--   mcp_calls               the new tools' names, and up to 15 routes (a draft's steps).
--   mcp_switches()          the two switches, for app_backend (control.settings is not app_backend's to read).
--   mcp_grants.loopback     the grant was made through an address on the person's own computer. mcp_grant_live()
--                           now ends such a grant at once while 'mcp.loopback' is off, not only new sign-ins.
--   agent_requests_mcp_draft_only: an assistant saves a change request only as 'ready' and as its own channel, and its
--                           grant must be the one making the call (app.mcp_grant). agent_requests_no_mcp_live (Slice 1) still stops it from making one
--                           live, discarding it or undoing it.

alter table mcp_grants drop constraint mcp_grants_scope_check;
alter table mcp_grants add constraint mcp_grants_scope_check check (scope in ('read', 'read draft'));

alter table mcp_grants add column loopback boolean not null default false;

-- Slice 1's live check, plus: a loopback grant stands only while the loopback switch is on.
create or replace function public.mcp_grant_live(p_grant uuid)
returns table (user_id uuid, school_id uuid, membership_id uuid, role text, token_version integer, scope text, client_id text)
language sql stable security definer set search_path = ''
as $$
  select g.user_id, g.school_id, g.membership_id, g.role, u.token_version, g.scope, g.client_id
    from public.mcp_grants g
    join public.users u on u.user_id = g.user_id and u.is_active
    join public.memberships m on m.membership_id = g.membership_id and m.user_id = g.user_id and m.school_id = g.school_id
                             and m.is_active and m.role::text = g.role
   where g.grant_id = p_grant
     and g.revoked_at is null
     and g.expires_at > now()
     and coalesce((select e.access_mode from public.school_entitlements e where e.school_id = g.school_id), 'full') <> 'suspended'
     and coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.enabled'), 'off') = 'on'
     and coalesce((select w.enabled from public.mcp_school_switches w where w.school_id = g.school_id), true)
     and (not g.loopback or coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.loopback'), 'off') = 'on')
$$;
revoke all on function public.mcp_grant_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_grant_live(uuid) to app_backend, app_user;

-- The record of calls names the new tools, and a draft's routes (up to 15 steps).
alter table mcp_calls drop constraint mcp_calls_tool_check;
alter table mcp_calls add constraint mcp_calls_tool_check
  check (tool in ('list', 'find', 'read', 'status', 'school_change_status', 'write_routes', 'school_draft_change'));
alter table mcp_calls drop constraint mcp_calls_routes_check;
alter table mcp_calls add constraint mcp_calls_routes_check check (cardinality(routes) <= 15);

insert into control.settings (key, value) values ('mcp.drafts', '"off"'::jsonb) on conflict (key) do nothing;
insert into control.settings (key, value) values ('mcp.loopback', '"off"'::jsonb) on conflict (key) do nothing;

alter table agent_requests add column channel text not null default 'app' check (channel in ('app', 'mcp'));
alter table agent_requests add column mcp_grant_id uuid references mcp_grants(grant_id) on delete set null;
alter table agent_requests add constraint agent_requests_mcp_grant check (channel = 'mcp' or mcp_grant_id is null);

create function public.mcp_switches() returns table (drafts boolean, loopback boolean)
language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.drafts'), 'off') = 'on',
         coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.loopback'), 'off') = 'on'
$$;
revoke all on function public.mcp_switches() from public, anon, authenticated, service_role;
grant execute on function public.mcp_switches() to app_backend, app_user;

create function public.agent_requests_mcp_draft_only() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if coalesce(current_setting('app.channel', true), '') = 'mcp' then
    if new.status <> 'ready' or new.channel <> 'mcp' or new.mcp_grant_id is null or new.reverse_of is not null
       or new.mcp_grant_id::text is distinct from nullif(current_setting('app.mcp_grant', true), '') then
      raise exception 'an assistant saves a change request only as a ready draft of its own' using errcode = '42501';
    end if;
  elsif new.channel = 'mcp' then
    raise exception 'only an assistant''s own transaction saves an assistant''s draft' using errcode = '42501';
  end if;
  return new;
end
$$;
revoke all on function public.agent_requests_mcp_draft_only() from public, anon, authenticated, service_role;
create trigger agent_requests_mcp_draft_only before insert on agent_requests
  for each row execute function public.agent_requests_mcp_draft_only();
