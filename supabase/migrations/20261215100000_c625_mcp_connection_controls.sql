-- C625: per-connection controls for the staff MCP (docs/45 §2).
--   mcp_grants.paused_at  set while the school has paused the connection. A pause is not a revoke: the grant, its
--                         refresh tokens and its consent all stay; only mcp_grant_live() answers nothing while it is set.
--   mcp_grants.areas      null = everything the role allows. Otherwise the school-app areas (modules) the connection may
--                         see, at least one. The ids are checked by the application against AREA_IDS.
-- mcp_grant_live() now refuses a paused grant and returns the areas; mcp_grant_paused() tells a paused call from an
-- ended one so the assistant can be told why. Same definer, search_path and callers as before. Grants and RLS of the
-- table are unchanged (app_backend only, no row security).

alter table mcp_grants add column paused_at timestamptz;
alter table mcp_grants add column areas text[];
alter table mcp_grants add constraint mcp_grants_areas_check
  check (areas is null or (cardinality(areas) between 1 and 60 and array_position(areas, null) is null));

drop function public.mcp_grant_live(uuid);
create function public.mcp_grant_live(p_grant uuid)
returns table (user_id uuid, school_id uuid, membership_id uuid, role text, token_version integer, scope text, client_id text, areas text[])
language sql stable security definer set search_path = ''
as $$
  select g.user_id, g.school_id, g.membership_id, g.role, u.token_version, g.scope, g.client_id, g.areas
    from public.mcp_grants g
    join public.users u on u.user_id = g.user_id and u.is_active
    join public.memberships m on m.membership_id = g.membership_id and m.user_id = g.user_id and m.school_id = g.school_id
                             and m.is_active and m.role::text = g.role
   where g.grant_id = p_grant
     and g.revoked_at is null
     and g.paused_at is null
     and g.expires_at > now()
     and coalesce((select e.access_mode from public.school_entitlements e where e.school_id = g.school_id), 'full') <> 'suspended'
     and coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.enabled'), 'off') = 'on'
     and coalesce((select w.enabled from public.mcp_school_switches w where w.school_id = g.school_id), true)
     and (not g.loopback or coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.loopback'), 'off') = 'on')
     and (g.role <> 'teacher' or coalesce((select w.teachers from public.mcp_school_switches w where w.school_id = g.school_id), false))
$$;
revoke all on function public.mcp_grant_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_grant_live(uuid) to app_backend, app_user;

-- The person a grant belongs to, only while it is paused and otherwise standing (not revoked, not run out); else null.
create function public.mcp_grant_paused(p_grant uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select g.user_id from public.mcp_grants g where g.grant_id = p_grant and g.paused_at is not null and g.revoked_at is null and g.expires_at > now()
$$;
revoke all on function public.mcp_grant_paused(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_grant_paused(uuid) to app_backend;
