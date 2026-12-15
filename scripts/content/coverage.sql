-- Library coverage report (docs/50 §2). Read only; run on TEST or production with execute_sql or psql.
-- One row per published syllabus (board, class, subject): what the catalog holds, what the checked library can
-- serve, what waits for review, and how often families asked. Sorted by asks, so the work order reads top down.
with cat as (
  select sv.board_id, sv.class_level, sv.subject,
         (select count(*) from content.chapters c where c.version_id = sv.version_id) as chapters,
         (select count(*) from content.topics t where t.version_id = sv.version_id) as topics
    from content.syllabus_versions sv
   where sv.status = 'published'
),
lib as (
  select board_id, class_level, subject,
         count(distinct topic_key) filter (where status = 'checked') as topics_checked,
         count(*) filter (where status = 'ai_made') as waiting_review,
         coalesce(sum(asks), 0) as asks
    from content.responses
   group by 1, 2, 3
),
chap as (
  select board_id, class_level, subject,
         count(*) filter (where status = 'published' and owner_account_id is null) as chapters_published,
         count(*) filter (where status in ('draft', 'reviewed') and owner_account_id is null) as chapters_pending
    from content.chapter_contents
   group by 1, 2, 3
)
select cat.board_id, cat.class_level, cat.subject, cat.chapters, cat.topics,
       coalesce(lib.topics_checked, 0) as topics_checked,
       case when cat.topics > 0 then round(100.0 * coalesce(lib.topics_checked, 0) / cat.topics, 1) end as pct_checked,
       coalesce(lib.waiting_review, 0) as waiting_review,
       coalesce(chap.chapters_published, 0) as chapters_published,
       coalesce(chap.chapters_pending, 0) as chapters_pending,
       coalesce(lib.asks, 0) as asks
  from cat
  left join lib using (board_id, class_level, subject)
  left join chap using (board_id, class_level, subject)
 order by asks desc, cat.board_id, cat.class_level, cat.subject;
