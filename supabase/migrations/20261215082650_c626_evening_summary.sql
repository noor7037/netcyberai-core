-- C626: the evening school summary for the principal.
--
-- 1. users.evening_summary_email: each person's own switch for the evening email. On until the person turns it off
--    (the summary is something the principal asked the school for); written only by the account service for the
--    signed-in person's own row, like users.ui_language. No new grant and no policy change.
-- 2. public.summary_evening_enqueue(): one job a school, each evening at 19:00 in India (13:30 UTC), for a school whose
--    records can be changed (full use, or a grace period that has not ended; not read-only, not suspended). The job asks
--    again when it runs. Queued only once the deployed runner has said it can run the type (platform_settings
--    'jobs.handlers', as for the other school checks). One job a school and day: the idempotency key says which.
-- Nothing is stored about the summary itself: it is counted from the school's own records when it is sent or opened.

alter table users add column if not exists evening_summary_email boolean not null default true;
comment on column users.evening_summary_email is 'This person gets the evening school summary by email (the principal). True until they turn it off.';

create function public.summary_evening_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, school_id, max_attempts)
  select 'summary.evening', jsonb_build_object('date', t.d::text), 'summary.evening:' || s.school_id::text || ':' || t.d::text, s.school_id, 5
    from (select (now() at time zone 'Asia/Kolkata')::date as d) t
    cross join schools s
    left join school_entitlements e on e.school_id = s.school_id
   where (coalesce(e.access_mode, 'full') = 'full' or (e.access_mode = 'grace' and (e.grace_ends_at is null or e.grace_ends_at > now())))
     and exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'summary.evening')
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.summary_evening_enqueue() from public, anon, authenticated, service_role;

-- 13:30 UTC is 19:00 in India. cron.schedule upserts by name. Where there is no scheduler (the test harness), nothing is scheduled.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('summary-evening', '30 13 * * *', 'select public.summary_evening_enqueue()');
  end if;
end $$;
