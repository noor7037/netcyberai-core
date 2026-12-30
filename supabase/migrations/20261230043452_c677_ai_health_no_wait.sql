-- C677: two AI requests at the same moment no longer block each other. Before its call a request locked the safety
-- model's health row and then the answering model's; after it, the same two the other way round, so two requests could
-- each wait for the other and one of them failed ("deadlock detected", three of 41 answer checks on 30 December).
-- Now a healthy provider's row is read without a lock, and a success on a healthy row is noted only when no one else is
-- writing it (just the time of the last call is skipped). Failures, and a provider that is not healthy, count as before.
-- Same names, arguments and rights as before. The usage ledger is unchanged: every attempt is still written.

create or replace function control.ai_circuit_admit(p_provider text, p_model text, p_cooldown_seconds integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  h record;
  cool interval := make_interval(secs => greatest(5, least(3600, coalesce(p_cooldown_seconds, 60))));
begin
  select state into h from control.ai_provider_health where provider_id = p_provider and model = p_model;
  if not found or h.state = 'closed' then return 'closed'; end if;
  -- Not healthy: one request at a time decides the trial. Another one deciding now means: not this request.
  select state, opened_at, trial_at into h from control.ai_provider_health where provider_id = p_provider and model = p_model for update skip locked;
  if not found then return 'open'; end if;
  if h.state = 'closed' then return 'closed'; end if;
  if (h.state = 'open' and h.opened_at + cool <= now()) or (h.state = 'half_open' and coalesce(h.trial_at, '-infinity') + cool <= now()) then
    update control.ai_provider_health set state = 'half_open', trial_at = now() where provider_id = p_provider and model = p_model;
    return 'trial';
  end if;
  return 'open';
end $$;

create or replace function control.record_ai_attempt(
  p_day date, p_profile text, p_provider text, p_model text, p_revision bigint, p_position integer, p_outcome text,
  p_latency_ms integer, p_tokens_in bigint, p_tokens_out bigint, p_streamed boolean, p_circuit text, p_open_after integer,
  p_source text default 'live', p_paid boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  n integer := greatest(1, least(20, coalesce(p_open_after, 5)));
  t_in bigint := greatest(coalesce(p_tokens_in, 0), 0);
  t_out bigint := greatest(coalesce(p_tokens_out, 0), 0);
  cost numeric(14, 6);
begin
  if p_circuit is null or p_circuit not in ('success', 'failure', 'neutral', 'none') then
    raise exception 'unknown circuit effect' using errcode = 'check_violation';
  end if;
  select round((t_in * pr.usd_per_mtok_in + t_out * pr.usd_per_mtok_out) / 1000000, 6) into cost
    from control.ai_model_prices pr where pr.provider_id = p_provider and pr.model = p_model;
  insert into control.ai_usage_ledger (day, profile_id, provider_id, model, revision_id, route_position, outcome, latency_ms, tokens_in, tokens_out, streamed, cost_usd, source, paid)
  values (p_day, p_profile, p_provider, p_model, p_revision, p_position, p_outcome, case when p_latency_ms is null then null else greatest(p_latency_ms, 0) end, t_in, t_out, coalesce(p_streamed, false), cost, coalesce(p_source, 'live'), coalesce(p_paid, false));
  if p_circuit = 'none' or not exists (select 1 from control.ai_providers where provider_id = p_provider) then return; end if;
  insert into control.ai_provider_health (provider_id, model) values (p_provider, p_model) on conflict do nothing;
  -- C677: a call that failed nothing, on a healthy row: noted without waiting for anyone.
  if p_circuit in ('success', 'neutral') and exists (
    select 1 from control.ai_provider_health where provider_id = p_provider and model = p_model and state = 'closed' and consecutive_failures = 0
  ) then
    update control.ai_provider_health h set last_outcome = p_outcome, last_at = now()
      from (select provider_id, model from control.ai_provider_health
             where provider_id = p_provider and model = p_model and state = 'closed' and consecutive_failures = 0 for update skip locked) free
     where h.provider_id = free.provider_id and h.model = free.model;
    return;
  end if;
  if p_circuit = 'success' then
    update control.ai_provider_health set state = 'closed', consecutive_failures = 0, opened_at = null, trial_at = null, last_outcome = p_outcome, last_at = now()
     where provider_id = p_provider and model = p_model;
  elsif p_circuit = 'failure' then
    update control.ai_provider_health
       set consecutive_failures = consecutive_failures + 1,
           state = case when state = 'half_open' or consecutive_failures + 1 >= n then 'open' else state end,
           opened_at = case when state = 'half_open' or (state = 'closed' and consecutive_failures + 1 >= n) then now() else opened_at end,
           trial_at = null, last_outcome = p_outcome, last_at = now()
     where provider_id = p_provider and model = p_model;
  else
    update control.ai_provider_health set last_outcome = p_outcome, last_at = now() where provider_id = p_provider and model = p_model;
  end if;
end $$;

-- The answer check reads with prompt v3 (one correct form of a fact is full credit; no correction of true words). Until
-- the code that has v3 is live, an unknown version falls back to the newest the code knows.
update control.ai_profiles set prompt_version = 'v3' where profile_id = 'family.answer_check' and prompt_version = 'v2';
