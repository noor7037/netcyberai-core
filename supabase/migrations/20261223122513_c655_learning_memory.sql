-- C655 (docs/54 §4, slice S1): the tutor's learning memory, one short note for each child and subject.
--
--   family.learning_memory  what the child has learnt, got wrong, what helps and what is next, rewritten from the new
--                           tutor turns once a chat has gone quiet. summary is capped; turns_seen is the newest turn the
--                           note has covered, so a turn is summarised once. A parent's Delete empties the summary and moves
--                           turns_seen to that moment, so the turns already covered are never summarised again.
--   Who:                    the account's own session reads and writes; on a child's own phone that child only, read only.
--                           Goes with the child and with the account (cascade). Staff hold no right on it.
--
-- The job: public.family_memory_enqueue() (pg_cron, every ten minutes) queues one family.memory job for each child and
-- subject whose newest turn is at least twenty minutes old and newer than turns_seen, only once the deployed runner can
-- run it. The payload holds ids and the subject, none of the child's words.

create table family.learning_memory (
  account_id uuid not null,
  child_id uuid not null,
  subject text not null check (subject ~ '^[a-z][a-z_]{1,39}$'),
  summary text not null default '' check (char_length(summary) <= 6000),
  turns_seen timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (child_id, subject),
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade
);
create index idx_family_learning_memory_account on family.learning_memory (account_id);

alter table family.learning_memory enable row level security;
alter table family.learning_memory force row level security;
revoke all on family.learning_memory from public, anon, authenticated, app_user, nca_super;

create policy learning_memory_own on family.learning_memory as permissive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy learning_memory_own_only on family.learning_memory as restrictive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy learning_memory_one_child on family.learning_memory as restrictive for all to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid)
  with check (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid);
create policy learning_memory_parent_adds on family.learning_memory as restrictive for insert to family_app
  with check (nullif(current_setting('app.current_child_id', true), '') is null);
create policy learning_memory_parent_changes on family.learning_memory as restrictive for update to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null)
  with check (nullif(current_setting('app.current_child_id', true), '') is null);

grant select, insert, update on family.learning_memory to family_app;

-- The session version of one account, for the job to run in that family's own session. The platform role only.
create function family.memory_account(p_account uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select token_version from family.accounts where account_id = p_account
$$;
revoke all on function family.memory_account(uuid) from public, anon, authenticated, app_user, family_app, service_role;
grant execute on function family.memory_account(uuid) to nca_super;

-- Twenty minutes of quiet, and only turns of the last week (an older one is not picked up again). The idempotency key
-- holds the newest turn's time, so a later turn makes a new job and a second sweep makes none.
create function public.family_memory_enqueue() returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into jobs (type, payload, idempotency_key, max_attempts)
  select 'family.memory',
         jsonb_build_object('accountId', t.account_id, 'childId', t.child_id, 'subject', t.subject),
         'family.memory:' || t.child_id || ':' || t.subject || ':' || extract(epoch from t.last_turn),
         3
    from (select m.account_id, m.child_id, c.subject, max(m.created_at) as last_turn
            from family.tutor_messages m
            join family.tutor_conversations c on c.conversation_id = m.conversation_id
           where m.created_at > now() - interval '7 days'
           group by m.account_id, m.child_id, c.subject) t
    left join family.learning_memory l on l.child_id = t.child_id and l.subject = t.subject
   where t.last_turn <= now() - interval '20 minutes'
     and (l.turns_seen is null or t.last_turn > l.turns_seen)
     and exists (select 1 from platform_settings p where p.key = 'jobs.handlers' and jsonb_typeof(p.value) = 'array' and p.value ? 'family.memory')
  on conflict (idempotency_key) do nothing
$$;
revoke all on function public.family_memory_enqueue() from public, anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('family-learning-memory', '*/10 * * * *', 'select public.family_memory_enqueue()');
  end if;
end $$;

-- The workload. It reads the child's own questions, so it carries a child's words and runs only on a provider Control has
-- cleared for minors (the trigger on control.ai_profiles). The route is set here only where both providers are already
-- cleared; anywhere else the profile stays off until Control chooses one.
insert into control.ai_profiles (profile_id, provider_id, model, prompt_version, carries_child_words, max_output_tokens)
values ('family.memory', null, null, 'v1', true, 1500)
on conflict (profile_id) do nothing;

update control.ai_profiles
   set provider_id = 'nvidia',
       model = 'nvidia/nemotron-3.5-lightning-30b-a3b',
       fallback = '[{"provider": "workers-ai", "model": "@cf/meta/llama-4-scout-17b-16e-instruct"}]'::jsonb
 where profile_id = 'family.memory' and provider_id is null
   and (select count(*) from control.ai_providers where provider_id in ('nvidia', 'workers-ai') and cleared_for_minors) = 2;
