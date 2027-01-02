-- Is the new production database ready for the switch? (docs/56 §4, stage A step 4; docs/18 §3; Decision Log C111, C723.)
-- Read-only: counts and names only, no row contents, no secret values. One line per question, the ones that are not
-- ready first. scripts/cutover/check_move.py runs it; it can also be run on its own in either project.
with
-- Every scheduled job the migrations make (test/db/move-tables.test.ts keeps this list equal to them).
want_job(name) as (values
  ('agent-messages-retention'), ('ai-health-probe'), ('ai-ops-daily'), ('ai-upkeep'), ('auditor-weekly'), ('automation-nightly'),
  ('billing-nightly'), ('early-warning-nightly'), ('family-chat-retention'), ('family-focus-sweep'), ('family-learning-memory'),
  ('family-push-scan'), ('family-quiz-enqueue'), ('fees-nightly'), ('future-expire-daily'), ('homework-follow-up'),
  ('jobs-retention-cleanup'), ('jobs-sweeper'), ('jobs-sweeper-history-cleanup'), ('marking-pictures-sweep'),
  ('marking-result-pdfs-sweep'), ('online-tests-sweep'), ('record-documents-pending-sweep'), ('staff-presence-close'), ('summary-evening')
),
want_bucket(name) as (values ('documents'), ('family-tutor'), ('family-voice-cache')),
-- role, may sign in, sees past row security
want_role(name, login, past_rls) as (values
  ('app_backend', true, false), ('app_user', false, false), ('audit_writer', false, false), ('family_app', false, false), ('nca_super', false, true)
),
people(what, n) as (
  select 'schools', count(*) from public.schools
  union all select 'school accounts', count(*) from public.users
  union all select 'students', count(*) from public.students
  union all select 'parents', count(*) from public.parents
  union all select 'staff invitations', count(*) from public.staff_invitations
  union all select 'school applications', count(*) from public.school_applications
  union all select 'families', count(*) from family.accounts
  union all select 'children', count(*) from family.children
  union all select 'sign-ins', count(*) from auth.users
  union all select 'stored files', count(*) from storage.objects
),
content(what, n, least) as (
  select 'published syllabuses', count(*), 1 from content.syllabus_versions where status = 'published'
  union all select 'chapters', count(*), 1 from content.chapters
  union all select 'topics', count(*), 1 from content.topics
  union all select 'English lessons', count(*), 1 from content.english_lessons
  union all select 'careers', count(*), 1 from content.careers
  union all select 'sealed AI keys', count(*), 1 from control.ai_credentials
  union all select 'sealed WhatsApp account', count(*), 1 from public.whatsapp_credentials
  union all select 'platform message templates', count(*), 1 from public.whatsapp_templates where school_id is null
  union all select 'plans', count(*), 1 from public.plans
),
checks(ok, what, found) as (
  select count(*) filter (where j.jobid is null) = 0, 'scheduled jobs, all switched on',
         coalesce('missing or off: ' || string_agg(w.name, ', ') filter (where j.jobid is null), count(*) || ' of ' || count(*))
    from want_job w left join cron.job j on j.jobname = w.name and j.active
  union all
  select count(*) = 0, 'no scheduled job nobody planned', coalesce(string_agg(j.jobname, ', '), 'none')
    from cron.job j where not exists (select 1 from want_job w where w.name = j.jobname)
  union all
  select bool_and(coalesce(not b.public, false)), 'file stores, all private', string_agg(w.name || case when b.id is null then ' MISSING' when b.public then ' PUBLIC' else '' end, ', ')
    from want_bucket w left join storage.buckets b on b.id = w.name
  union all
  select count(*) = 0, 'no public file store', coalesce(string_agg(b.id, ', '), 'none') from storage.buckets b where b.public
  union all
  select bool_and(coalesce(r.rolcanlogin = w.login and r.rolbypassrls = w.past_rls and not r.rolsuper, false)), 'the app''s five roles',
         string_agg(w.name || case when r.oid is null then ' MISSING' when r.rolcanlogin <> w.login or r.rolbypassrls <> w.past_rls or r.rolsuper then ' WRONG' else '' end, ', ')
    from want_role w left join pg_roles r on r.rolname = w.name
  union all
  select count(*) = 2, 'the scheduled jobs'' address and secret are set', count(*) || ' of 2'
    from vault.secrets where name in ('jobs_runner_url', 'jobs_runner_secret')
  union all
  select coalesce(bool_and(decrypted_secret = 'https://www.netcyberai.com/api/jobs/run'), false), 'the scheduled jobs call the live site',
         case when count(*) = 0 then 'not set' when bool_and(decrypted_secret = 'https://www.netcyberai.com/api/jobs/run') then 'yes' else 'another address' end
    from vault.decrypted_secrets where name = 'jobs_runner_url'
  union all
  select coalesce(bool_and(value = '"off"'::jsonb), false), 'the AI testing mode is off', coalesce(string_agg(value::text, ''), 'not set') from control.settings where key = 'ai.testing_mode'
  union all
  select coalesce(bool_and(value = 'true'::jsonb), false), 'families join by invitation only', coalesce(string_agg(value::text, ''), 'not set') from control.settings where key = 'family.invite_only'
  union all
  select n = 0, 'nobody yet: ' || what, n::text from people
  union all
  select n >= least, 'copied: ' || what, n::text from content
)
select case when ok then 'ok' else 'NOT READY' end as answer, what, found from checks order by ok, what;
