-- C682: the online-test sweep is queued only when it has something to do. It was queued every two minutes since October
-- (over 21,000 runs) though no child had sat an online test. Two minutes stays the rhythm: an attempt past its deadline, or
-- an ended one with no script yet, is picked up at the next tick. Both questions have their own index
-- (online_attempts_due, online_attempts_unmarked). The grants stay as they are: nobody but the scheduler runs this.
create or replace function public.online_sweep_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, max_attempts)
  select 'online.sweep', jsonb_build_object('at', t.m), 'online.sweep:' || t.m, 2
    from (select to_char(date_trunc('minute', now() at time zone 'UTC'), 'YYYY-MM-DD"T"HH24:MI') as m) t
   where exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'online.sweep')
     and (exists (select 1 from online_attempts o where o.state = 'open' and o.deadline_at < now())
          or exists (select 1 from online_attempts o where o.sheet_id is null and o.state in ('submitted', 'timed_out')))
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.online_sweep_enqueue() from public, anon, authenticated, service_role;
