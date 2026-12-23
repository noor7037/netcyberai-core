-- Slice 2B (docs/47): the principal may let teachers connect an assistant.
--
--   mcp_school_switches.teachers  off unless the principal turns it on. Off ends every teacher's grant at its next
--                                 call (mcp_grant_live), not only new sign-ins.
--   mcp_grants.role               a teacher, too.
--   mcp_open()                    says whether teachers may connect, for the consent page and the account panel.
--   mcp_calls                     the new 'context' tool.
--
-- A teacher's assistant sees and drafts only within the teacher's own classes; that is enforced in the app
-- (src/lib/mcp/teacher.ts) on top of the database's own teacher rules (teacher_own_class_ids()).

alter table mcp_school_switches add column teachers boolean not null default false;

-- A teacher may hold a grant (only while the switch is on: mcp_grant_live).
alter table mcp_grants drop constraint mcp_grants_role_check;
alter table mcp_grants add constraint mcp_grants_role_check check (role in ('principal', 'school_admin', 'teacher'));

-- Slice 2's live check, plus: a teacher's grant stands only while the school lets teachers connect.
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
     and (g.role <> 'teacher' or coalesce((select w.teachers from public.mcp_school_switches w where w.school_id = g.school_id), false))
$$;
revoke all on function public.mcp_grant_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_grant_live(uuid) to app_backend, app_user;

drop function public.mcp_open(uuid);
create function public.mcp_open(p_school uuid) returns table (platform boolean, school boolean, teachers boolean)
language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.enabled'), 'off') = 'on',
         coalesce((select w.enabled from public.mcp_school_switches w where w.school_id = p_school), true),
         coalesce((select w.teachers from public.mcp_school_switches w where w.school_id = p_school), false)
$$;
revoke all on function public.mcp_open(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_open(uuid) to app_backend;

alter table mcp_calls drop constraint mcp_calls_tool_check;
alter table mcp_calls add constraint mcp_calls_tool_check
  check (tool in ('list', 'find', 'read', 'status', 'context', 'school_change_status', 'write_routes', 'school_draft_change'));
