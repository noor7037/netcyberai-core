-- C644 follow-up: a child's repeat tap on a syllabus topic costs nothing. An AI-made answer is shown live to the child
-- who tapped, kept for review in content.responses, and served to no other child until it is checked. So that the SAME
-- child is not charged a second model call for the same tap, the answer shown to them is kept here, for them only.
--
--   family.child_topic_answers  one row per child, subject, topic and language: the answer blocks exactly as shown.
--                               Never read for another child. Words the child typed are not kept here (a topic tap
--                               has none), and the blocks carry no child name (the name is filled in on the phone).
--   Who:                        the child's own phone (app.current_child_id) reads and adds that one child's rows; a
--                               parent session reads and adds for the account's children. Rows are never updated by
--                               the app, and go with the child (cascade).

create table family.child_topic_answers (
  answer_id uuid primary key default gen_random_uuid(),
  account_id uuid not null,
  child_id uuid not null,
  subject text not null check (subject ~ '^[a-z][a-z_]{1,39}$'),
  topic_key text not null check (topic_key ~ '^[a-z0-9][a-z0-9._-]{2,159}$'),
  language text not null check (language in ('en', 'hi')),
  blocks jsonb not null check (jsonb_typeof(blocks) = 'array'),
  created_at timestamptz not null default now(),
  foreign key (account_id, child_id) references family.children (account_id, child_id) on delete cascade
);
create unique index child_topic_answers_one on family.child_topic_answers (child_id, subject, topic_key, language);
create index idx_family_child_topic_answers_account on family.child_topic_answers (account_id);

alter table family.child_topic_answers enable row level security;
alter table family.child_topic_answers force row level security;
revoke all on family.child_topic_answers from public, anon, authenticated, app_user, nca_super;

create policy child_topic_answers_own on family.child_topic_answers as permissive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy child_topic_answers_own_only on family.child_topic_answers as restrictive for all to family_app
  using (account_id = family.current_account()) with check (account_id = family.current_account());
create policy child_topic_answers_one_child on family.child_topic_answers as restrictive for all to family_app
  using (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid)
  with check (nullif(current_setting('app.current_child_id', true), '') is null or child_id = nullif(current_setting('app.current_child_id', true), '')::uuid);

grant select, insert on family.child_topic_answers to family_app;
