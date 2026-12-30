-- C673: a child's spoken or typed answer checked against the book's own marking points, with one to five stars.
--
--   family.ai_daily.answer_checks   how many answers one account had checked today, beside the tutor's requests.
--   control.ai_profiles             the family.answer_check workload (a child's words: a provider cleared for minors
--                                   only); it follows the tutor's chain until Control gives it one (platform.ts chainFrom).
--   control.settings                the family's daily allowance, read live.
-- No table: the answer is read once and not stored.

alter table family.ai_daily add column answer_checks integer not null default 0 check (answer_checks >= 0);

insert into control.ai_profiles (profile_id, provider_id, model, prompt_version, carries_child_words, max_output_tokens)
values ('family.answer_check', null, null, 'v1', true, 500)
on conflict (profile_id) do nothing;

insert into control.settings (key, value) values ('family.answer_check.daily_requests', '100'::jsonb)
on conflict (key) do nothing;
