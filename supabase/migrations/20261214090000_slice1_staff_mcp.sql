-- Slice 1 (docs/45): a principal or office admin connects an outside assistant (Claude first) to their own school, read
-- only. The app is its own OAuth 2.1 server: the School app's sign-in, authenticator and step-up decide who connects,
-- and a grant row decides, live on every call, whether the connection still stands.
--
-- Every table here is kept exactly like `sessions` and `trusted_devices`: no row level security, reached only through
-- app_backend's own grants (withBackendConnection), never as app_user or the platform role. Nothing here is a school's
-- record; a grant names a person, a membership and a school, and the code filters every read by them.
--
--   mcp_clients         an assistant that registered itself (RFC 7591): its name and exact return addresses.
--   mcp_grants          one person's consent for one assistant at one school, read only. Revoked by the person, the
--                       principal or the office admin, or when a refresh token or a sign-in code is used twice.
--   mcp_auth_codes      sign-in codes: 60 seconds, once, bound to the PKCE challenge. Stored as a hash.
--   mcp_refresh_tokens  30 days, rotated at every use, stored as a hash. A spent one used again ends the grant.
--   mcp_rate_windows    fixed-window counters, shared by every server instance (there is no other shared store).
--   mcp_calls           what an assistant looked up: tool, routes, outcome, sizes, time. Never what it asked or got.
--   mcp_school_switches a school's own switch for assistants. No row: on (when the platform switch is on).
--
-- mcp_grant_live(): the live check every MCP call and every token makes, in one query: the grant, the person, their
-- membership and role, the school's account, the platform switch and the school's switch.
--
-- agent_requests_no_mcp_live: a change request never goes live, is never discarded and never undone while the
-- transaction belongs to an assistant (app.channel = 'mcp', set by withTenantContext). The fourth lock behind the
-- read-only transaction, the write guard and the engine's own refusal.

create table mcp_clients (
  client_id     text primary key check (client_id ~ '^mcp_[A-Za-z0-9_-]{32}$'),
  client_name   text not null check (char_length(client_name) between 1 and 100),
  redirect_uris text[] not null check (cardinality(redirect_uris) between 1 and 5),
  created_at    timestamptz not null default now(),
  first_used_at timestamptz
);

create table mcp_grants (
  grant_id      uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(user_id) on delete cascade,
  membership_id uuid not null references memberships(membership_id) on delete cascade,
  school_id     uuid not null references schools(school_id),
  role          text not null check (role in ('principal', 'school_admin')),
  client_id     text not null references mcp_clients(client_id) on delete cascade,
  client_name   text not null check (char_length(client_name) between 1 and 100),
  scope         text not null check (scope = 'read'),
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  last_used_at  timestamptz,
  revoked_at    timestamptz,
  revoked_by    uuid,
  revoke_reason text check (revoke_reason in ('person', 'office', 'refresh_reuse', 'code_reuse')),
  check ((revoked_at is null) = (revoke_reason is null))
);
create index mcp_grants_user on mcp_grants (user_id) where revoked_at is null;
create index mcp_grants_school on mcp_grants (school_id) where revoked_at is null;

create table mcp_auth_codes (
  code_hash      text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  grant_id       uuid not null references mcp_grants(grant_id) on delete cascade,
  client_id      text not null,
  redirect_uri   text not null,
  code_challenge text not null check (code_challenge ~ '^[A-Za-z0-9_-]{43}$'),
  expires_at     timestamptz not null,
  used_at        timestamptz
);

create table mcp_refresh_tokens (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  grant_id   uuid not null references mcp_grants(grant_id) on delete cascade,
  client_id  text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index mcp_refresh_tokens_grant on mcp_refresh_tokens (grant_id);

create table mcp_rate_windows (
  bucket       text not null check (char_length(bucket) between 1 and 120),
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, window_start)
);

create table mcp_calls (
  call_id    uuid primary key default gen_random_uuid(),
  grant_id   uuid not null references mcp_grants(grant_id) on delete cascade,
  school_id  uuid not null references schools(school_id),
  tool       text not null check (tool in ('list', 'find', 'read', 'status')),
  routes     text[] not null default '{}' check (cardinality(routes) <= 5),
  outcome    text not null check (outcome in ('ok', 'refused', 'failed')),
  rows_sent  integer not null default 0,
  bytes_sent integer not null default 0,
  ms         integer not null default 0,
  created_at timestamptz not null default now()
);
create index mcp_calls_grant_recent on mcp_calls (grant_id, created_at desc);

create table mcp_school_switches (
  school_id  uuid primary key references schools(school_id),
  enabled    boolean not null,
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);

grant select, insert, update on mcp_clients, mcp_grants, mcp_auth_codes, mcp_refresh_tokens, mcp_rate_windows, mcp_school_switches to app_backend;
grant select, insert on mcp_calls to app_backend; -- a record of what was looked up is written once, never changed
-- The clean-up at each registration: unused assistants after a day, spent codes, old counters.
grant delete on mcp_clients, mcp_auth_codes, mcp_rate_windows to app_backend;
alter table mcp_clients disable row level security;
alter table mcp_grants disable row level security;
alter table mcp_auth_codes disable row level security;
alter table mcp_refresh_tokens disable row level security;
alter table mcp_rate_windows disable row level security;
alter table mcp_calls disable row level security;
alter table mcp_school_switches disable row level security;
revoke select, insert, update, delete on mcp_clients, mcp_grants, mcp_auth_codes, mcp_refresh_tokens, mcp_rate_windows, mcp_calls, mcp_school_switches from app_user, nca_super;
revoke all on mcp_clients, mcp_grants, mcp_auth_codes, mcp_refresh_tokens, mcp_rate_windows, mcp_calls, mcp_school_switches from public, anon, authenticated, service_role;

-- The platform switch: off until Control turns it on.
insert into control.settings (key, value) values ('mcp.enabled', '"off"'::jsonb) on conflict (key) do nothing;

create function public.mcp_grant_live(p_grant uuid)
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
$$;
revoke all on function public.mcp_grant_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_grant_live(uuid) to app_backend, app_user;

-- Whether assistants may connect at a school now: the platform switch and the school's own. The consent page and the
-- account panel say so before anyone is asked to sign anything.
create function public.mcp_open(p_school uuid) returns table (platform boolean, school boolean)
language sql stable security definer set search_path = ''
as $$
  select coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.enabled'), 'off') = 'on',
         coalesce((select w.enabled from public.mcp_school_switches w where w.school_id = p_school), true)
$$;
revoke all on function public.mcp_open(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_open(uuid) to app_backend;

create function public.agent_requests_no_mcp_live() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if coalesce(current_setting('app.channel', true), '') = 'mcp' and new.status is distinct from old.status
     and new.status in ('live', 'discarded', 'undone') then
    raise exception 'an assistant cannot approve, discard or undo a change request' using errcode = '42501';
  end if;
  return new;
end
$$;
revoke all on function public.agent_requests_no_mcp_live() from public, anon, authenticated, service_role;
create trigger agent_requests_no_mcp_live before update on agent_requests
  for each row execute function public.agent_requests_no_mcp_live();
