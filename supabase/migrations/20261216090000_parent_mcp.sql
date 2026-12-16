-- Parent MCP, slice P1 (docs/51 §8; C615, C633, C635): a parent connects their own assistant for one child, read only.
-- A separate grant kind from the staff MCP: its own grants, codes, refresh tokens and call record, its own live check,
-- and its own platform switch. A parent's access token carries the family MCP address as its audience, so it is refused
-- by the staff MCP, and a staff token by this one. Kept like the staff MCP's tables (Slice 1): reached only through
-- app_backend's own grants, never as app_user, family_app or the platform role. No child's name is stored here.

create table mcp_family_grants (
  grant_id      uuid primary key default gen_random_uuid(),
  account_id    uuid not null,
  child_id      uuid not null,
  client_id     text not null references mcp_clients(client_id) on delete cascade,
  client_name   text not null check (char_length(client_name) between 1 and 100),
  scope         text not null check (scope = 'read'),
  created_at    timestamptz not null default now(),
  -- C615: 30 days, never longer.
  expires_at    timestamptz not null,
  last_used_at  timestamptz,
  revoked_at    timestamptz,
  revoke_reason text check (revoke_reason in ('parent', 'refresh_reuse', 'code_reuse')),
  check ((revoked_at is null) = (revoke_reason is null)),
  check (expires_at <= created_at + interval '30 days'),
  -- The child and the account go together; removing either removes the grant.
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade
);
create index mcp_family_grants_account on mcp_family_grants (account_id) where revoked_at is null;

create table mcp_family_auth_codes (
  code_hash      text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  grant_id       uuid not null references mcp_family_grants(grant_id) on delete cascade,
  client_id      text not null,
  redirect_uri   text not null,
  code_challenge text not null check (code_challenge ~ '^[A-Za-z0-9_-]{43}$'),
  expires_at     timestamptz not null,
  used_at        timestamptz
);
create index mcp_family_auth_codes_grant on mcp_family_auth_codes (grant_id);

create table mcp_family_refresh_tokens (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  grant_id   uuid not null references mcp_family_grants(grant_id) on delete cascade,
  client_id  text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index mcp_family_refresh_tokens_grant on mcp_family_refresh_tokens (grant_id);

-- What was looked up, never the arguments or the answer: the tool, the outcome, sizes and time.
create table mcp_family_calls (
  call_id    bigint generated always as identity primary key,
  grant_id   uuid not null references mcp_family_grants(grant_id) on delete cascade,
  account_id uuid not null,
  tool       text not null check (tool ~ '^[a-z_]{1,40}$'),
  outcome    text not null check (outcome in ('ok', 'refused', 'failed')),
  bytes_sent integer not null default 0 check (bytes_sent >= 0),
  ms         integer not null default 0 check (ms >= 0),
  created_at timestamptz not null default now()
);
create index mcp_family_calls_account on mcp_family_calls (account_id, created_at desc);

grant select, insert, update on mcp_family_grants, mcp_family_auth_codes, mcp_family_refresh_tokens to app_backend;
grant select, insert on mcp_family_calls to app_backend; -- written once, never changed
grant delete on mcp_family_auth_codes to app_backend;    -- the clean-up of long-spent codes
alter table mcp_family_grants disable row level security;
alter table mcp_family_auth_codes disable row level security;
alter table mcp_family_refresh_tokens disable row level security;
alter table mcp_family_calls disable row level security;
revoke select, insert, update, delete on mcp_family_grants, mcp_family_auth_codes, mcp_family_refresh_tokens, mcp_family_calls from app_user, nca_super, family_app;
revoke all on mcp_family_grants, mcp_family_auth_codes, mcp_family_refresh_tokens, mcp_family_calls from public, anon, authenticated, service_role;

-- The platform switch for parents (C633): seeded off here; the platform turns it on (TEST first). Off stops every parent
-- grant at its next call.
insert into control.settings (key, value) values ('mcp.parents', '"off"'::jsonb) on conflict (key) do nothing;

-- The grant as it stands now: revoked, expired, the account signed out everywhere (token version), the child removed,
-- or the parents' switch off all end it.
create function public.mcp_family_grant_live(p_grant uuid)
returns table (account_id uuid, child_id uuid, token_version integer, scope text, client_id text)
language sql stable security definer set search_path = ''
as $$
  select g.account_id, g.child_id, a.token_version, g.scope, g.client_id
    from public.mcp_family_grants g
    join family.accounts a on a.account_id = g.account_id
    join family.children c on c.account_id = g.account_id and c.child_id = g.child_id
   where g.grant_id = p_grant
     and g.revoked_at is null
     and g.expires_at > now()
     and coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.parents'), 'off') = 'on'
$$;
revoke all on function public.mcp_family_grant_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.mcp_family_grant_live(uuid) to app_backend;

create function public.mcp_parents_open() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select s.value #>> '{}' from control.settings s where s.key = 'mcp.parents'), 'off') = 'on' $$;
revoke all on function public.mcp_parents_open() from public, anon, authenticated, service_role;
grant execute on function public.mcp_parents_open() to app_backend;
