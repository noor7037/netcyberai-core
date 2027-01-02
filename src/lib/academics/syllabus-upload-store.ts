import type { PoolClient } from 'pg';
import { activePromptVersion, prepareText, type PreparedText } from '@/lib/ai/platform';
import { syllabusReadPrompt } from '@/lib/ai/prompts/academics.syllabus_read';
import { writeAuditLog } from '@/lib/audit/log';
import { classOrderSql } from '@/lib/classes/class-order';
import { indiaDate } from '@/lib/time/india';
import { chaptersOfReply, lineKey, linesOf, type Line, type UploadChapter, type UploadGroup, type UploadMode, type UploadSet } from './syllabus-upload';
import type { Actor } from './taught';

// A school's own syllabus (C722), the part with a database. Every function runs in the caller's tenant transaction:
// row level security holds who may write the syllabus map (a teacher, their own classes). The class-and-subject pairs
// are the ones somebody teaches, as on the rest of the page (syllabus-library.ts).

type Pair = { class_id: string; class_name: string; grade: string | null; subject_id: string; subject_name: string; units: number };

export async function uploadGroups(db: PoolClient, actor: Actor): Promise<UploadGroup[]> {
  const { rows } = await db.query(
    `select c.class_id, c.name as class_name, c.grade, s.subject_id, s.name as subject_name,
            (select count(*) from syllabus_units u where u.school_id = $1 and u.class_id = c.class_id and u.subject_id = s.subject_id)::int as units
       from (select distinct ts.class_id, ts.subject_id from teacher_subjects ts where ts.school_id = $1) p
       join classes c on c.school_id = $1 and c.class_id = p.class_id
       join subjects s on s.school_id = $1 and s.subject_id = p.subject_id and s.retired_at is null
      where ($2::text <> 'teacher' or p.class_id = any (public.teacher_own_class_ids()))
      order by ${classOrderSql('c')}, c.class_id, s.name`,
    [actor.schoolId, actor.role]
  );
  const groups = new Map<string, UploadGroup>();
  for (const r of rows as Pair[]) {
    const level = r.grade?.trim() || r.class_name;
    const key = `${level}:${r.subject_id}`;
    const g = groups.get(key) ?? { level, subjectId: r.subject_id, subjectName: r.subject_name, classes: [] };
    g.classes.push({ classId: r.class_id, name: r.class_name, units: r.units });
    groups.set(key, g);
  }
  return [...groups.values()];
}

// ---- saving ----------------------------------------------------------------------------------------------------------

// `stayed`: lines of the old map kept because they were taught, or are in a test or a note. `already`: lines of the
// upload the map had.
export type SaveResult = { ok: true; added: number; removed: number; stayed: number; already: number; pairs: number } | { ok: false; reason: 'not_allowed' };

export async function saveUpload(db: PoolClient, actor: Actor, sets: readonly UploadSet[], mode: UploadMode): Promise<SaveResult> {
  const mayWrite = new Set((await uploadGroups(db, actor)).flatMap((g) => g.classes.map((c) => `${c.classId}:${g.subjectId}`)));
  // Two lists for one class and subject (a sheet with "6" and "6-A") are one, in their order.
  const wanted = new Map<string, Line[]>();
  for (const s of sets) {
    for (const classId of s.classIds) {
      const key = `${classId}:${s.subjectId}`;
      if (!mayWrite.has(key)) return { ok: false, reason: 'not_allowed' };
      wanted.set(key, [...(wanted.get(key) ?? []), ...linesOf(s.chapters)]);
    }
  }
  const keys = [...wanted.keys()].sort();
  const classIds = keys.map((k) => k.split(':')[0]);
  const subjectIds = keys.map((k) => k.split(':')[1]);
  // Two people saving the same map wait for each other, so neither writes a line the other just wrote.
  await db.query(`select pg_advisory_xact_lock(hashtextextended('syllabus_units:' || $1, 0))`, [actor.schoolId]);

  let removed = 0;
  let stayed = 0;
  if (mode === 'replace') {
    const gone = await db.query(
      `delete from syllabus_units u using unnest($2::uuid[], $3::uuid[]) as want(class_id, subject_id)
        where u.school_id = $1 and u.class_id = want.class_id and u.subject_id = want.subject_id
          and u.unit_id not in (select public.syllabus_units_used($2::uuid[], $3::uuid[]))
        returning u.unit_id`,
      [actor.schoolId, classIds, subjectIds]
    );
    removed = gone.rows.length;
  }
  const { rows: kept } = await db.query(
    `select u.class_id, u.subject_id, u.position, u.chapter, u.topic from syllabus_units u
       join unnest($2::uuid[], $3::uuid[]) as want(class_id, subject_id) on want.class_id = u.class_id and want.subject_id = u.subject_id
      where u.school_id = $1`,
    [actor.schoolId, classIds, subjectIds]
  );
  if (mode === 'replace') stayed = kept.length;
  const have = new Map<string, { last: number; lines: Set<string> }>(keys.map((k) => [k, { last: 0, lines: new Set<string>() }]));
  for (const r of kept as { class_id: string; subject_id: string; position: number; chapter: string; topic: string }[]) {
    const h = have.get(`${r.class_id}:${r.subject_id}`)!;
    h.last = Math.max(h.last, r.position);
    h.lines.add(lineKey(r));
  }

  const rows: { classId: string; subjectId: string; position: number; line: Line }[] = [];
  let already = 0;
  for (const [key, lines] of wanted) {
    const h = have.get(key)!;
    const [classId, subjectId] = key.split(':');
    for (const line of lines) {
      if (h.lines.has(lineKey(line))) {
        already += 1;
        continue;
      }
      h.lines.add(lineKey(line));
      rows.push({ classId, subjectId, position: (h.last += 1), line });
    }
  }
  if (rows.length) {
    await db.query(
      `insert into syllabus_units (school_id, class_id, subject_id, position, chapter, topic, created_by)
       select $1, n.class_id, n.subject_id, n.position, n.chapter, n.topic, $2
         from unnest($3::uuid[], $4::uuid[], $5::int[], $6::text[], $7::text[]) as n(class_id, subject_id, position, chapter, topic)`,
      [actor.schoolId, actor.userId, rows.map((r) => r.classId), rows.map((r) => r.subjectId), rows.map((r) => r.position), rows.map((r) => r.line.chapter), rows.map((r) => r.line.topic)]
    );
  }
  const result = { added: rows.length, removed, stayed, already, pairs: keys.length };
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'syllabus.uploaded', targetType: 'syllabus_units', afterState: { mode, ...result } });
  return { ok: true, ...result };
}

// ---- reading one page ------------------------------------------------------------------------------------------------

// Pages one person may read in an India day: a cost guard, room for a whole school's books in two days.
export const DAILY_PAGES = 80;
export const PAGE_READ_EVENT = 'syllabus.page_read';

export type PageAsk = { classId: string; subjectId: string; page: number; pages: number; carry: string | null };
export type PagePrepared = { ok: true; text: PreparedText } | { ok: false; reason: 'not_allowed' | 'day_limit' | 'ai_off' };

// The picture goes to the reader and is not kept; the audit row holds counts, never a title.
export async function prepareSyllabusPage(db: PoolClient, actor: Actor, ask: PageAsk, jpeg: Uint8Array): Promise<PagePrepared> {
  const group = (await uploadGroups(db, actor)).find((g) => g.subjectId === ask.subjectId && g.classes.some((c) => c.classId === ask.classId));
  if (!group) return { ok: false, reason: 'not_allowed' };
  const { rows } = await db.query(
    `select count(*)::int as n from audit_log
      where school_id = $1 and actor_user_id = $2 and event_action = $3
        and occurred_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')`,
    [actor.schoolId, actor.userId, PAGE_READ_EVENT]
  );
  if (Number(rows[0]?.n ?? 0) >= DAILY_PAGES) return { ok: false, reason: 'day_limit' };
  const prompt = syllabusReadPrompt(await activePromptVersion(db, 'academics.syllabus_read'));
  const about = { level: group.level, subject: group.subjectName, page: ask.page, pages: ask.pages, carry: ask.carry };
  const p = await prepareText(db, { accountId: actor.schoolId, childFirstNames: [], day: indiaDate() }, 'academics.syllabus_read', {
    system: prompt.system(about),
    messages: [{ role: 'user', content: prompt.user(about), images: [{ mediaType: 'image/jpeg', base64: Buffer.from(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength).toString('base64') }] }],
    responseFormat: 'json',
    maxTokens: 6000,
    temperature: 0,
  });
  return p.ok ? { ok: true, text: p.text } : { ok: false, reason: 'ai_off' };
}

export async function sendSyllabusPage(text: PreparedText, record: (save: (db: PoolClient) => Promise<void>) => Promise<void>, actor: Actor, ask: PageAsk): Promise<UploadChapter[] | null> {
  const sent = await text.send();
  const chapters = sent.result.ok ? chaptersOfReply(sent.result.text) : null;
  await record(async (db) => {
    await sent.record(db);
    await writeAuditLog(db, {
      schoolId: actor.schoolId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      eventAction: PAGE_READ_EVENT,
      targetType: 'syllabus_page',
      afterState: { page: ask.page, pages: ask.pages, read: chapters !== null, chapters: chapters?.length ?? 0, provider: sent.result.ok ? sent.result.provider : null, model: sent.result.ok ? sent.result.model : null },
    });
  });
  return chapters;
}
