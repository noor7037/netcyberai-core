-- C656 (docs/54 §2): one-time tickets for the live tutor call's relay. The token route writes a row as the signed-in
-- family; the relay (a Supabase Edge Function, on the database's own connection) deletes it on use. A row holds the
-- ticket's hash and the call's locked setup sealed with the ticket itself, which is never stored here, so the table
-- gives nothing on its own. A ticket lives about a minute. No session role can read a row.
--
-- Rollback: drop table control.live_relay_tickets.

create table control.live_relay_tickets (
  ticket_hash text primary key check (ticket_hash ~ '^[0-9a-f]{64}$'),
  account_id uuid not null references family.accounts (account_id) on delete cascade,
  sealed text not null check (char_length(sealed) <= 200000),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 seconds' check (expires_at <= created_at + interval '5 minutes')
);
create index idx_live_relay_tickets_account on control.live_relay_tickets (account_id);

alter table control.live_relay_tickets enable row level security;
alter table control.live_relay_tickets force row level security;
revoke all on control.live_relay_tickets from public, anon, authenticated, service_role, app_user, nca_super, family_app;
grant insert on control.live_relay_tickets to family_app;

create policy live_relay_tickets_own_insert on control.live_relay_tickets as permissive for insert to family_app
  with check (account_id = family.current_account());
