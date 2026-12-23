-- C652 (Decision Log C645, founder): a child's raw tutor chat is kept 90 days. Progress, checked answers and the chat's short
-- summary are kept longer, so the Learning Vault still shows history. A daily job removes the turns older than 90 days.
--
-- What goes: family.tutor_messages rows whose created_at is more than the keep days old (a turn made exactly that long ago
-- stays), and with each turn its family.tutor_attachments rows (the foreign key cascades; the job removes their files from
-- the private bucket first, in the app). What stays: the chat row with its summary, subject, dates and turn_count. A chat's
-- title is the child's own words, the start of a question, so it goes with that question, even when newer turns stay; the
-- chat's next question gives it a new one. A chat with no turn,
-- no summary, no quiz and no file of any kind is removed. Files kept for a chapter test (kept_for = 'test') belong to no
-- turn and are never listed here. updated_at and last_at are not touched, so an old chat never moves up the list.
--
-- Four definer functions, execute for nca_super only (the platform role the job runs as), as control.ai_ledger_retention;
-- each refuses fewer than 90 keep days. The scheduler enqueues the job once a day, only once the deployed runner can run it.

-- 1. The files of the oldest turns that have any: up to p_limit turns, all their files. The app removes these from the
--    bucket, then asks for the turns to go (2).
create function family.chat_retention_files(p_now timestamptz, p_keep_days integer, p_limit integer)
returns table (message_id uuid, attachment_id uuid, account_id uuid, mime text, storage_key text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_now is null or p_keep_days is null or p_keep_days < 90 or p_limit is null or p_limit < 1 or p_limit > 5000 then
    raise exception 'chat_retention_files: keep at least 90 days' using errcode = 'check_violation';
  end if;
  return query
    with due as (
      select m.message_id, m.created_at
        from family.tutor_messages m
       where m.created_at < p_now - make_interval(days => p_keep_days)
         and exists (select 1 from family.tutor_attachments x where x.message_id = m.message_id and x.kept_for is null)
       order by m.created_at, m.message_id
       limit p_limit
    )
    select a.message_id, a.attachment_id, a.account_id, a.mime, a.storage_key
      from due d join family.tutor_attachments a on a.message_id = d.message_id
     order by d.created_at, d.message_id, a.attachment_id;
end $$;
revoke all on function family.chat_retention_files(timestamptz, integer, integer) from public, anon, authenticated, app_user, family_app, service_role;
grant execute on function family.chat_retention_files(timestamptz, integer, integer) to nca_super;

-- 2. After turns of a chat are gone (inside 3 and 4 only; nobody may call it): the title (the start of a question) is set
--    to null unless that question is still there; a chat with nothing left to show is removed, unless a summary, a quiz or any file still belongs to it.
create function family.chat_retention_tidy(p_conversations uuid[])
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_conversations is null or cardinality(p_conversations) = 0 then return; end if;
  update family.tutor_conversations c set title = null
   where c.conversation_id = any (p_conversations) and c.title is not null
     and not exists (select 1 from family.tutor_messages m where m.conversation_id = c.conversation_id and m.role = 'child' and starts_with(m.body, c.title));
  delete from family.tutor_conversations c
   where c.conversation_id = any (p_conversations)
     and c.summary is null
     and not exists (select 1 from family.tutor_messages m where m.conversation_id = c.conversation_id)
     and not exists (select 1 from family.session_quizzes q where q.conversation_id = c.conversation_id)
     and not exists (select 1 from family.tutor_attachments x where x.conversation_id = c.conversation_id);
end $$;
revoke all on function family.chat_retention_tidy(uuid[]) from public, anon, authenticated, app_user, family_app, service_role, nca_super;

-- 3. The turns named (their files already removed from the bucket by the app): only those older than the keep days.
create function family.chat_retention_remove_turns(p_now timestamptz, p_keep_days integer, p_messages uuid[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  gone uuid[];
  n integer;
begin
  if p_now is null or p_keep_days is null or p_keep_days < 90 then
    raise exception 'chat_retention_remove_turns: keep at least 90 days' using errcode = 'check_violation';
  end if;
  if p_messages is null or cardinality(p_messages) = 0 then return 0; end if;
  with d as (
    delete from family.tutor_messages m
     where m.message_id = any (p_messages) and m.created_at < p_now - make_interval(days => p_keep_days)
    returning m.conversation_id
  )
  select coalesce(array_agg(distinct d.conversation_id), '{}'), count(*)::integer into gone, n from d;
  perform family.chat_retention_tidy(gone);
  return n;
end $$;
revoke all on function family.chat_retention_remove_turns(timestamptz, integer, uuid[]) from public, anon, authenticated, app_user, family_app, service_role;
grant execute on function family.chat_retention_remove_turns(timestamptz, integer, uuid[]) to nca_super;

-- 4. Up to p_limit of the oldest turns that have no file row at all, older than the keep days.
create function family.chat_retention_remove_plain(p_now timestamptz, p_keep_days integer, p_limit integer)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  gone uuid[];
  n integer;
begin
  if p_now is null or p_keep_days is null or p_keep_days < 90 or p_limit is null or p_limit < 1 or p_limit > 20000 then
    raise exception 'chat_retention_remove_plain: keep at least 90 days' using errcode = 'check_violation';
  end if;
  with due as (
    select m.message_id from family.tutor_messages m
     where m.created_at < p_now - make_interval(days => p_keep_days)
       and not exists (select 1 from family.tutor_attachments x where x.message_id = m.message_id)
     order by m.created_at, m.message_id
     limit p_limit
  ), d as (
    delete from family.tutor_messages m using due where m.message_id = due.message_id
    returning m.conversation_id
  )
  select coalesce(array_agg(distinct d.conversation_id), '{}'), count(*)::integer into gone, n from d;
  perform family.chat_retention_tidy(gone);
  return n;
end $$;
revoke all on function family.chat_retention_remove_plain(timestamptz, integer, integer) from public, anon, authenticated, app_user, family_app, service_role;
grant execute on function family.chat_retention_remove_plain(timestamptz, integer, integer) to nca_super;

-- Once a day (the idempotency key is the India day), only once the deployed runner can run it.
create function public.family_chat_retention_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, max_attempts)
  select 'family.chat_retention', jsonb_build_object('day', t.d), 'family.chat_retention:' || t.d, 3
    from (select to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as d) t
   where exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'family.chat_retention')
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.family_chat_retention_enqueue() from public, anon, authenticated, service_role;

-- Each day at 21:30 UTC, which is 03:00 in India. cron.schedule upserts by name. Where there is no scheduler (the test
-- harness), nothing is scheduled.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('family-chat-retention', '30 21 * * *', 'select public.family_chat_retention_enqueue()');
  end if;
end $$;
