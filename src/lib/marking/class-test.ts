import { writeAuditLog } from '@/lib/audit/log';
import { classOrderSql } from '@/lib/classes/class-order';
import { PAPER_NAME_MAX, type CheckPaper, type CheckPlace, type CheckScreen } from '@/lib/contracts/check-copies';
import type { SetupScreen } from '@/lib/contracts/marking';
import { EXAM_READERS, EXAM_RUNNERS } from '@/lib/exams/exams';
import { schemeParts, TO_ENTER_SQL } from '@/lib/exams/papers';
import type { GradingScheme } from '@/lib/exams/scheme';
import { schemeInForce } from '@/lib/exams/schemes';
import { classLabel } from '@/lib/frameworks/class-label';
import { isUuid } from '@/lib/frameworks/custom-fields';
import { t, type Lang } from '@/lib/i18n';
import type { Sql } from '@/lib/jobs/types';
import { aiMarkingState, type Actor } from './context';
import { questionsTotal } from './rollup';
import { saveSetup, type SetupProblem } from './setup';

// "Check copies" (C684): a teacher picks a class and subject, photographs the question paper and goes straight to the
// copies. The exam is made behind the scenes when the questions are saved: one exam with one paper, in the teacher's
// own name, through the database's start_class_test (the only way a teacher makes one; the office's rules on exams are
// as they were). It counts as a class test ("other"), so it enters no report card unless the office chooses. Everything
// runs in the caller's own tenant transaction.

// The part of the school's grading scheme that a written test is: the one with the largest share, the first of equals.
export function writtenPart(scheme: Pick<GradingScheme, 'components'> | null): { key: string; name: string; share: number | null } {
  return schemeParts(scheme).reduce((best, p) => ((p.share ?? 0) > (best.share ?? 0) ? p : best));
}

// ---- the first screen ------------------------------------------------------------------------------------------------

// The papers of this person's that wait for marks, with how far their copies have come; the newest first.
async function waitingPapers(db: Sql, schoolId: string): Promise<(CheckPaper & { classId: string; subjectId: string })[]> {
  const { rows } = await db.query(
    `select p.paper_id, p.class_id, p.subject_id, p.paper_date::text as paper_date, e.name, e.quick,
            (select count(*) from marking_questions q where q.school_id = $1 and q.paper_id = p.paper_id) as questions,
            (select count(*) from marking_sheets s where s.school_id = $1 and s.paper_id = p.paper_id and s.state <> 'set_aside') as copies,
            (select count(*) from marking_sheets s where s.school_id = $1 and s.paper_id = p.paper_id and s.state = 'marked' and s.student_id is not null and cardinality(s.flags) = 0) as ready,
            (select count(*) from marking_sheets s where s.school_id = $1 and s.paper_id = p.paper_id
                and (s.state = 'failed' or (s.state = 'marked' and (s.student_id is null or cardinality(s.flags) > 0)) or (s.state = 'approved' and 'changed' = any (s.flags)))) as needs
       from (${TO_ENTER_SQL}) w
       join exam_papers p on p.school_id = $1 and p.paper_id = w.paper_id
       join exams e on e.school_id = $1 and e.exam_id = p.exam_id
      order by p.paper_date desc nulls last, p.created_at desc, p.paper_id`,
    [schoolId]
  );
  return rows.map((r) => ({
    paperId: r.paper_id,
    classId: r.class_id,
    subjectId: r.subject_id,
    examName: r.name,
    date: r.paper_date ?? null,
    classTest: r.quick === true,
    questions: Number(r.questions),
    copies: Number(r.copies),
    ready: Number(r.ready),
    needs: Number(r.needs),
  }));
}

export async function checkScreen(db: Sql, actor: Actor): Promise<CheckScreen | null> {
  if (!EXAM_READERS.includes(actor.role)) return null;
  const office = EXAM_RUNNERS.includes(actor.role);
  // A class's subjects are those someone teaches in it. The database's own rule (may_enter_marks) decides which are
  // this person's: their own, and every subject of a class they are class teacher of; the office has them all.
  const { rows } = await db.query(
    `select c.class_id, c.name, c.section, sb.subject_id, sb.name as subject_name,
            exists (select 1 from teacher_subjects ts join teachers tt on tt.school_id = ts.school_id and tt.teacher_id = ts.teacher_id
                     where ts.school_id = $1 and ts.class_id = c.class_id and ts.subject_id = sb.subject_id and tt.user_id = $2) as own
       from classes c
       cross join subjects sb
      where c.school_id = $1 and sb.school_id = $1
        and ($3 or c.class_id in (select unnest(public.teacher_own_class_ids())))
        and (exists (select 1 from teacher_subjects ts where ts.school_id = $1 and ts.class_id = c.class_id and ts.subject_id = sb.subject_id)
             or not exists (select 1 from teacher_subjects ts where ts.school_id = $1 and ts.class_id = c.class_id))
        and public.may_enter_marks(c.class_id, sb.subject_id)
      order by ${classOrderSql('c')}, c.class_id, sb.name, sb.subject_id`,
    [actor.schoolId, actor.userId, office]
  );
  const waiting = await waitingPapers(db, actor.schoolId);
  const places: CheckPlace[] = rows.map((r) => ({
    classId: r.class_id,
    className: classLabel(r.name, r.section) ?? '',
    subjectId: r.subject_id,
    subjectName: r.subject_name,
    own: r.own === true,
    papers: waiting
      .filter((w) => w.classId === r.class_id && w.subjectId === r.subject_id)
      .map(({ classId: _c, subjectId: _s, ...p }) => p),
  }));
  const { key, name } = writtenPart((await schemeInForce(db, actor.schoolId))?.scheme ?? null);
  const ai = await aiMarkingState(db, actor.schoolId);
  return { places: [...places.filter((p) => p.own), ...places.filter((p) => !p.own)], part: { key, name }, ai: { on: ai.on, why: ai.why } };
}

// ---- saving the questions makes the test -----------------------------------------------------------------------------

export type StartProblem = SetupProblem | 'name' | 'total' | 'class';
export type StartResult = { ok: true; paperId: string; screen: SetupScreen } | { ok: false; reason: StartProblem; at?: number; field?: string };

const clean = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

export async function startClassTest(db: Sql, actor: Actor, raw: unknown, lang: Lang, now: Date = new Date()): Promise<StartResult> {
  if (!EXAM_READERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const body = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  if (!isUuid(body.classId) || !isUuid(body.subjectId)) return { ok: false, reason: 'class' };
  const typed = clean(body.name);
  if (typed.length > PAPER_NAME_MAX) return { ok: false, reason: 'name' };
  const place = (
    await db.query(
      `select c.name, c.section, sb.name as subject_name, public.may_enter_marks(c.class_id, sb.subject_id) as may
         from classes c join subjects sb on sb.school_id = c.school_id and sb.subject_id = $3
        where c.school_id = $1 and c.class_id = $2`,
      [actor.schoolId, body.classId, body.subjectId]
    )
  ).rows[0];
  if (!place) return { ok: false, reason: 'class' };
  if (place.may !== true) return { ok: false, reason: 'not_allowed' };

  // The screen's id for this test. Sent again (the first answer was lost on the way), it is the same test: its questions
  // are saved as they are now, and no second one is made.
  const id = isUuid(body.paperId) ? body.paperId : null;
  const part = writtenPart((await schemeInForce(db, actor.schoolId))?.scheme ?? null);
  const list = Array.isArray(body.questions) ? body.questions : [];
  if (!list.length) return { ok: false, reason: 'question', at: 0, field: 'question' };
  // Every question of a class test is in its one part, whatever the screen sent.
  const questions = list.map((q) => (typeof q === 'object' && q !== null ? { ...q, component: part.key } : q));
  const counts = ((body.setup as Record<string, unknown> | undefined)?.choiceCounts ?? {}) as Record<string, number>;
  const total = questionsTotal(
    questions.map((q, i) => {
      const x = (q ?? {}) as { maxMarks?: unknown; choiceGroup?: unknown };
      return { questionId: String(i), component: part.key, maxMarks: typeof x.maxMarks === 'number' && Number.isFinite(x.maxMarks) ? x.maxMarks : 0, choiceGroup: typeof x.choiceGroup === 'string' && x.choiceGroup ? x.choiceGroup.trim().toUpperCase() : null };
    }),
    counts && typeof counts === 'object' ? counts : {}
  );
  if (!(total > 0) || total > 1000) return { ok: false, reason: 'total' };

  if (id) {
    const made = (
      await db.query(
        `select 1 from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
          where p.school_id = $1 and p.paper_id = $2 and p.class_id = $3 and p.subject_id = $4 and e.quick and e.created_by = $5`,
        [actor.schoolId, id, body.classId, body.subjectId, actor.userId]
      )
    ).rows.length;
    if (made) {
      const again = await saveSetup(db, actor, id, { setup: body.setup, questions });
      return again.ok ? { ok: true, paperId: id, screen: again.screen } : again;
    }
  }

  const where = [classLabel(place.name, place.section), place.subject_name].filter(Boolean).join(' ');
  const day = now.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  const name = (typed ? [typed, where] : [t(lang, 'chk.defaultName'), where, day]).join(' · ').slice(0, 110);
  // The test and its questions together, or neither: a question the server refuses leaves no empty test behind.
  await db.query('savepoint class_test');
  const undo = () => db.query('rollback to savepoint class_test');
  let paperId: string;
  let saved: Awaited<ReturnType<typeof saveSetup>>;
  try {
    paperId = (await db.query(`select public.start_class_test($1, $2, $3, $4::jsonb, $5) as id`, [body.classId, body.subjectId, name, JSON.stringify({ ...part, max: total }), id])).rows[0].id as string;
    saved = await saveSetup(db, actor, paperId, { setup: body.setup, questions });
  } catch (err) {
    await undo();
    if ((err as { code?: string }).code === '42501') return { ok: false, reason: 'not_allowed' };
    throw err;
  }
  if (!saved.ok) {
    await undo();
    return saved;
  }
  await db.query('release savepoint class_test');
  // The name is the teacher's own typing, so it stays off the audit log, which is never erased.
  await writeAuditLog(db, {
    schoolId: actor.schoolId,
    actorUserId: actor.userId,
    actorRole: actor.role,
    eventAction: 'exam.made',
    targetType: 'exams',
    targetId: saved.screen.paper.examId,
    afterState: { exam_type: 'other', class_test: true, class_id: body.classId, subject_id: body.subjectId, papers: 1, total },
  });
  return { ok: true, paperId, screen: saved.screen };
}

// A class test begun by mistake goes, while it has no marks and no copies.
export async function removeClassTest(db: Sql, actor: Actor, paperId: string): Promise<{ ok: true } | { ok: false; reason: 'not_allowed' | 'not_found' | 'has_marks' }> {
  if (!EXAM_READERS.includes(actor.role)) return { ok: false, reason: 'not_allowed' };
  const row = isUuid(paperId)
    ? (await db.query(`select e.exam_id, e.quick, p.class_id, p.subject_id from exam_papers p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id where p.school_id = $1 and p.paper_id = $2`, [actor.schoolId, paperId])).rows[0]
    : null;
  if (!row || row.quick !== true) return { ok: false, reason: 'not_found' };
  if ((await db.query(`select public.remove_class_test($1) as gone`, [paperId])).rows[0]?.gone !== true) return { ok: false, reason: 'has_marks' };
  await writeAuditLog(db, { schoolId: actor.schoolId, actorUserId: actor.userId, actorRole: actor.role, eventAction: 'exam.removed', targetType: 'exams', targetId: row.exam_id, afterState: { class_test: true, class_id: row.class_id, subject_id: row.subject_id, papers: 1 } });
  return { ok: true };
}
