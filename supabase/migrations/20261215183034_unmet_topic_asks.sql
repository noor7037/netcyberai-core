-- Unmet demand (docs/50 §2, §5 slice 2; Decision Log C634): since Slice 0 a topic with no checked card and no
-- published text is refused before any model call, so nothing records that a child asked. This counts those refusals
-- per board, class, subject, topic, language and day. It holds no child, no account, no device and no words: only
-- what the library lacks and how often it was wanted. It is the content factory's work queue.
create table content.topic_asks (
  board_id text not null check (board_id ~ '^[A-Z][A-Z0-9-]{1,15}$'),
  class_level smallint not null check (class_level between -2 and 12),
  subject text not null check (subject ~ '^[a-z][a-z_]{1,39}$'),
  -- '*' when the question named a subject but no syllabus topic.
  topic_key text not null check (topic_key = '*' or topic_key ~ '^[a-z0-9][a-z0-9._-]{2,159}$'),
  language text not null check (language in ('en', 'hi')),
  day date not null,
  asks integer not null default 0 check (asks >= 0),
  primary key (board_id, class_level, subject, topic_key, language, day)
);
create index topic_asks_day on content.topic_asks (day);

alter table content.topic_asks enable row level security;
alter table content.topic_asks force row level security;
-- Nobody but the platform reads it (nca_super bypasses row security); a family only ever adds one, through the function.
revoke all on content.topic_asks from public, anon, authenticated, service_role, app_user, family_app;
grant select on content.topic_asks to nca_super;

-- One unmet ask. Only for a board and class the calling family has a child in (the board as syllabusBoardOf names it), so no family can raise another class's queue
-- (as content.count_waiting_ask). The day is India's, as the rest of the family app counts days.
create function content.count_unmet_ask(p_board text, p_class integer, p_subject text, p_topic text, p_language text)
returns void
language sql security definer set search_path = '' as $$
  insert into content.topic_asks (board_id, class_level, subject, topic_key, language, day, asks)
  select p_board, p_class, p_subject, p_topic, p_language, (now() at time zone 'Asia/Kolkata')::date, 1
   where exists (select 1 from family.children c
                  where c.account_id = family.current_account() and c.class_level = p_class
                    and p_board = case when c.board_id = 'STATE' then 'ST-' || substr(c.state_code, 4) else c.board_id end)
  on conflict (board_id, class_level, subject, topic_key, language, day) do update set asks = content.topic_asks.asks + 1
$$;
revoke all on function content.count_unmet_ask(text, integer, text, text, text) from public, anon, authenticated, service_role;
grant execute on function content.count_unmet_ask(text, integer, text, text, text) to family_app;
