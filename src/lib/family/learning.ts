import { recomputeTopic } from './account';
import { lessonOf } from './lessons';
import { noteRevisits } from './plan';
import type { ItemSecret } from './items';
import { SUBJECT_LIST_KEYS, subjectListOf } from '@/lib/contracts/subjects';
import { SUBJECTS, canChangeFreeSubject, type Subject } from './modules';
import { doneCounts, drawAllowed } from './draw-done';

// Learning records (docs/family-app/02 §4.1–4.2; M1-6, C252). Progress moves only on checked answers: an answer is
// checked on the server against the sealed key, recorded as an attempt, and the topic's progress is recomputed from
// attempts alone. Mastered = right on two days at least seven days apart. Nothing about behaviour is recorded: no time
// in the app, no pages opened. The parent sees and deletes the answers (P2).

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export async function setting(db: Db, key: string, fallback: number): Promise<number> {
  const { rows } = await db.query(`select value from control.settings where key = $1`, [key]);
  const v = Number(rows[0]?.value);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

// Subjects open to every child (C298), as Control set them: only known subject ids are kept.
export async function openSubjects(db: Db): Promise<Subject[]> {
  return subjectListOf((await db.query(`select value from control.settings where key = $1`, [SUBJECT_LIST_KEYS.open])).rows[0]?.value);
}

// Subjects whose chapters and topics show only an explanation NetCyberAI has checked (C300): no AI-made one, and none
// made live. A typed question, a follow-up and a wrong answer's retry stay live, under the AI platform's checks.
export async function reviewedOnlySubjects(db: Db): Promise<Subject[]> {
  return subjectListOf((await db.query(`select value from control.settings where key = $1`, [SUBJECT_LIST_KEYS.reviewed_only])).rows[0]?.value);
}

// The child's free subject: the first subject they study becomes it. Returns whether this subject is open. A subject
// open to every child (C298) is open and is never claimed, so it cannot use up the free subject.
export async function claimSubject(db: Db, accountId: string, childId: string, subject: Subject): Promise<boolean> {
  if ((await openSubjects(db)).includes(subject)) return true;
  const { rows } = await db.query(
    `update family.children set free_subject = $3, free_subject_set_at = now()
      where account_id = $1 and child_id = $2 and free_subject is null
      returning free_subject`,
    [accountId, childId, subject]
  );
  if (rows[0]) return true;
  const { rows: now } = await db.query(`select free_subject from family.children where account_id = $1 and child_id = $2`, [accountId, childId]);
  return now[0]?.free_subject === subject;
}

// The parent changes a child's free subject, once the change window has passed since it was last set. A subject open to
// every child (C298) is open already, so it is never made the free one.
export async function changeFreeSubject(db: Db, accountId: string, childId: string, subject: Subject): Promise<'changed' | 'too_soon' | 'not_found' | 'open_to_all'> {
  if ((await openSubjects(db)).includes(subject)) return 'open_to_all';
  const { rows } = await db.query(`select free_subject, free_subject_set_at from family.children where account_id = $1 and child_id = $2 for update`, [accountId, childId]);
  if (!rows[0]) return 'not_found';
  if (rows[0].free_subject === subject) return 'changed';
  const days = await setting(db, 'family.free_subject_change_days', 90);
  const setAt = rows[0].free_subject_set_at ? new Date(String(rows[0].free_subject_set_at)) : null;
  if (rows[0].free_subject && !canChangeFreeSubject(setAt, days)) return 'too_soon';
  await db.query(`update family.children set free_subject = $3, free_subject_set_at = now() where account_id = $1 and child_id = $2`, [accountId, childId, subject]);
  return 'changed';
}

// A checked answer: kept as the child saw it (question and chosen option), then the topic's returns are noted (M2-2: a
// wrong answer brings it back after 3 and 10 days) and its progress is recomputed. A typed question's items count as
// answers but move no syllabus topic. `revisitOn` is the day a wrong answer's topic comes back.
export async function recordAnswer(
  db: Db,
  a: { accountId: string; childId: string; item: ItemSecret; choice: number; hintUsed: boolean; day: string; itemKey?: string }
): Promise<{ correct: boolean; revisitOn: string | null }> {
  const correct = a.choice === a.item.a;
  if (!(SUBJECTS as readonly string[]).includes(a.item.s)) return { correct, revisitOn: null };
  const shown = `${a.item.q} → ${a.item.o[a.choice] ?? ''}`.slice(0, 500);
  await db.query(
    `insert into family.attempts (account_id, child_id, subject, topic_key, item_key, kind, answer, correct, hint_used, answered_on)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [a.accountId, a.childId, a.item.s, a.item.k, (a.itemKey ?? `${a.item.k}#${a.item.i}`).slice(0, 120), a.item.kind, shown, correct, a.hintUsed, a.day]
  );
  if (a.item.k.endsWith('.question')) return { correct, revisitOn: null };
  const revisitOn = await noteRevisits(db, { accountId: a.accountId, childId: a.childId, topicKey: a.item.k, subject: a.item.s, day: a.day, correct });
  await recomputeTopic(db, a.accountId, a.childId, a.item.k);
  return { correct, revisitOn };
}

export type TopicProgress = { topicKey: string; subject: Subject; title: string; answered: number; correct: number; mastered: boolean; lastCorrectOn: string | null };

const dateText = (v: unknown) => (v ? (typeof v === 'string' ? v.slice(0, 10) : `${(v as Date).getFullYear()}-${String((v as Date).getMonth() + 1).padStart(2, '0')}-${String((v as Date).getDate()).padStart(2, '0')}`) : null);

// The child's topics with progress, newest first, with their titles from the book or the catalog released to everyone.
export async function childProgress(db: Db, accountId: string, childId: string, lang: 'en' | 'hi'): Promise<TopicProgress[]> {
  const { rows } = await db.query(
    `select p.topic_key, p.subject, p.answered, p.correct, p.mastered_on, p.last_correct_on,
            (select coalesce(case when $3 = 'hi' then t.title_hi end, t.title_en) from content.topics t
               join content.syllabus_versions v on v.version_id = t.version_id
              where t.topic_key = p.topic_key and v.status = 'published' and v.audience = 'everyone' order by v.academic_year desc limit 1) as topic_title,
            (select coalesce(case when $3 = 'hi' then c.title_hi end, c.title_en) from content.chapters c
               join content.syllabus_versions v on v.version_id = c.version_id
              where c.chapter_key = p.topic_key and v.status = 'published' and v.audience = 'everyone' order by v.academic_year desc limit 1) as chapter_title
       from family.topic_progress p where p.account_id = $1 and p.child_id = $2 order by p.updated_at desc limit 50`,
    [accountId, childId, lang]
  );
  return rows
    // A lesson of a book (C648) has its title in the book, not in the catalog.
    .map((r) => ({ ...r, title: lessonOf(String(r.topic_key), lang)?.title ?? r.topic_title ?? r.chapter_title }) as typeof r & { title: unknown })
    .filter((r) => r.title)
    .map((r) => ({
      topicKey: String(r.topic_key),
      subject: r.subject as Subject,
      title: String(r.title),
      answered: Number(r.answered),
      correct: Number(r.correct),
      mastered: r.mastered_on !== null,
      lastCorrectOn: dateText(r.last_correct_on),
    }));
}

// The parent's calm card: the last seven days in a few plain facts. No comparison with other children, no streaks, no
// time in the app.
export type CalmCard = { childId: string; answers: number; right: number; topics: number; mastered: number; practisedTitles: string[] };

export async function calmCard(db: Db, accountId: string, childId: string, today: string, lang: 'en' | 'hi'): Promise<CalmCard> {
  const { rows } = await db.query(
    `select count(*)::int as answers, count(*) filter (where correct)::int as right_answers, count(distinct topic_key) filter (where topic_key not like '%.question')::int as topics
       from family.attempts where account_id = $1 and child_id = $2 and answered_on > $3::date - 7`,
    [accountId, childId, today]
  );
  const progress = await childProgress(db, accountId, childId, lang);
  return {
    childId,
    answers: Number(rows[0]?.answers ?? 0),
    right: Number(rows[0]?.right_answers ?? 0),
    topics: Number(rows[0]?.topics ?? 0),
    mastered: progress.filter((p) => p.mastered).length,
    practisedTitles: progress.slice(0, 3).map((p) => p.title),
  };
}

// The parent's week for one child (C506): answers checked on each of the last seven India days (oldest first, today
// last), the share right per subject so far, and the latest topics practised. Counts of what the child did; the app
// does not record minutes, so none are shown or guessed.
export type ParentWeek = {
  childId: string;
  days: { day: string; answers: number }[];
  subjects: { subject: Subject; answered: number; correct: number }[];
  latest: { title: string; subject: Subject; answered: number; correct: number; mastered: boolean; lastOn: string | null }[];
  // C514: drawing templates completed (a count only, never a score) in the same seven India days and in all, and whether
  // the parent allowed all drawing activities for the child.
  draw: { week: number; all: number; allowed: boolean };
};

export async function parentWeek(db: Db, accountId: string, childId: string, today: string, lang: 'en' | 'hi'): Promise<ParentWeek> {
  const { rows } = await db.query(
    `select answered_on::text as day, count(*)::int as n from family.attempts
      where account_id = $1 and child_id = $2 and answered_on > $3::date - 7 and answered_on <= $3::date group by answered_on`,
    [accountId, childId, today]
  );
  const per = new Map(rows.map((r) => [String(r.day).slice(0, 10), Number(r.n)]));
  const base = Date.parse(`${today}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(base + (i - 6) * 86_400_000).toISOString().slice(0, 10);
    return { day, answers: per.get(day) ?? 0 };
  });
  const progress = (await childProgress(db, accountId, childId, lang)).filter((p) => p.answered > 0);
  const bySubject = new Map<Subject, { answered: number; correct: number }>();
  for (const p of progress) {
    const s = bySubject.get(p.subject) ?? { answered: 0, correct: 0 };
    s.answered += p.answered;
    s.correct += p.correct;
    bySubject.set(p.subject, s);
  }
  return {
    childId,
    days,
    subjects: [...bySubject].map(([subject, v]) => ({ subject, ...v })),
    latest: progress.slice(0, 5).map((p) => ({ title: p.title, subject: p.subject, answered: p.answered, correct: p.correct, mastered: p.mastered, lastOn: p.lastCorrectOn })),
    draw: { ...(await doneCounts(db, accountId, childId, `${days[0].day}T00:00:00+05:30`, `${new Date(base + 86_400_000).toISOString().slice(0, 10)}T00:00:00+05:30`)), allowed: await drawAllowed(db, accountId, childId) },
  };
}
