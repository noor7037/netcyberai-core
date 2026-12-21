-- "This is wrong" (Decision Log C649): a child taps once when a tutor's answer or a lesson looks wrong, and a NetCyberAI
-- teacher reads only what was marked, instead of checking every answer by hand.
--
-- family.content_reports says which answer or which lesson, and nothing more: no words from the child, and no copy of the
-- answer. A marked answer is read where it already is, so when its chat goes (cleared by the family, or past its keep
-- days) the report goes with it. Staff reach it through the two functions below, which never return a name, an email, an
-- account, a child or the child's own question. A report that has been dealt with is deleted.
create table family.content_reports (
  report_id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  child_id uuid not null,
  -- One of the two: a tutor's answer, or a written lesson (the book chapter's key and the lesson's id).
  message_id uuid,
  topic_key text check (topic_key is null or topic_key ~ '^u\.[a-z0-9][a-z0-9._-]{2,119}\.t[0-9]{2}$'),
  lang text not null check (lang in ('en', 'hi')),
  created_at timestamptz not null default now(),
  check ((message_id is null) <> (topic_key is null)),
  -- A child marks the same thing once.
  unique (child_id, message_id),
  unique (child_id, topic_key),
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade,
  foreign key (message_id, account_id, child_id) references family.tutor_messages (message_id, account_id, child_id) on delete cascade
);
create index idx_family_content_reports_account on family.content_reports (account_id, child_id, created_at desc);
create index idx_family_content_reports_message on family.content_reports (message_id) where message_id is not null;
create index idx_family_content_reports_topic on family.content_reports (topic_key) where topic_key is not null;

alter table family.content_reports enable row level security;
alter table family.content_reports force row level security;
revoke all on family.content_reports from public, anon, authenticated, service_role, app_user, nca_super;

create policy content_reports_own on family.content_reports as permissive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy content_reports_own_only on family.content_reports as restrictive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy content_reports_one_child on family.content_reports as restrictive for all to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid)
  with check (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid);

grant select, insert on family.content_reports to family_app;

-- Control's door to the reports: the lessons, most children first, and the answers, newest first. Only a tutor's turn is
-- ever returned, so a report can never show a child's own words as a report.
create function family.control_content_reports()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object('topic_key', l.topic_key, 'children', l.children, 'last_at', l.last_at) order by l.children desc, l.last_at desc, l.topic_key)
        from (select r.topic_key, count(*) as children, max(r.created_at) as last_at
                from family.content_reports r
               where r.topic_key is not null
               group by r.topic_key
               order by 2 desc, 3 desc, 1
               limit 100) l), '[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('report_id', a.report_id, 'subject', a.subject, 'class_level', a.class_level, 'lang', a.lang, 'created_at', a.created_at, 'blocks', a.blocks) order by a.created_at desc, a.report_id)
        from (select r.report_id, c.subject, k.class_level, r.lang, r.created_at, m.blocks
                from family.content_reports r
                join family.tutor_messages m on m.message_id = r.message_id and m.role = 'tutor'
                join family.tutor_conversations c on c.conversation_id = m.conversation_id
                join family.children k on k.child_id = r.child_id
               order by r.created_at desc, r.report_id
               limit 50) a), '[]'::jsonb),
    'answers_total', (select count(*) from family.content_reports r where r.message_id is not null)
  )
$$;
revoke all on function family.control_content_reports() from public, anon, authenticated, service_role;
grant execute on function family.control_content_reports() to nca_super;

-- A teacher has dealt with one marked answer, or with one lesson (every child's mark on it). Returns how many went.
create function family.control_close_content_report(p_report uuid, p_topic text)
returns integer
language sql volatile security definer set search_path = '' as $$
  with gone as (
    delete from family.content_reports r
     where (p_topic is null and r.report_id = p_report and r.message_id is not null)
        or (p_report is null and r.topic_key = p_topic)
    returning 1
  )
  select count(*)::integer from gone
$$;
revoke all on function family.control_close_content_report(uuid, text) from public, anon, authenticated, service_role;
grant execute on function family.control_close_content_report(uuid, text) to nca_super;
