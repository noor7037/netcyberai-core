import type { PoolClient } from 'pg';
import { activePromptVersion, prepareText, type PreparedText } from '@/lib/ai/platform';
import { readQuestionPaperPrompt, type PaperCarry } from '@/lib/ai/prompts/exams.read_question_paper';
import { writeAuditLog } from '@/lib/audit/log';
import { indiaDate } from '@/lib/time/india';
import { aiMarkingState, type Actor, type AiMarkingState } from './context';
import { parsePaperPage, type PaperPage } from './question-paper';

// The server side of reading a question paper (C684), a page at a time, as the admission register is read (W21-M5):
// in the school's transaction, whether it may read now and the request through the platform's checks; with no
// connection held, the reading; back in a transaction, the metering and one audit row of counts. The picture is not
// kept, and no word of the paper reaches a log or the audit: the questions go back to the teacher's form.

// Question-paper pages one person may read in an India day: a cost guard, far above a day's tests. They do not count
// against the school's month of answer-sheet pages.
export const PAPER_DAILY_PAGES = 40;
export const PAPER_READ_EVENT = 'marking.question_paper_read';

export type PaperAsk = { page: number; pages: number; carry: PaperCarry | null };
export type PaperPrepared = { ok: true; text: PreparedText } | { ok: false; reason: 'ai_off'; why: AiMarkingState['why'] } | { ok: false; reason: 'day_limit' };

// Counted from the person's own audit rows, which they may read (a teacher does not read another's).
async function pagesToday(db: PoolClient, actor: Actor): Promise<number> {
  const { rows } = await db.query(
    `select count(*)::int as n from audit_log
      where school_id = $1 and actor_user_id = $2 and event_action = $3
        and occurred_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')`,
    [actor.schoolId, actor.userId, PAPER_READ_EVENT]
  );
  return Number(rows[0]?.n ?? 0);
}

export async function preparePaperRead(db: PoolClient, actor: Actor, ask: PaperAsk, jpeg: Uint8Array): Promise<PaperPrepared> {
  const ai = await aiMarkingState(db, actor.schoolId);
  if (!ai.on) return { ok: false, reason: 'ai_off', why: ai.why };
  if ((await pagesToday(db, actor)) >= PAPER_DAILY_PAGES) return { ok: false, reason: 'day_limit' };
  const prompt = readQuestionPaperPrompt(await activePromptVersion(db, 'exams.read_question_paper'));
  const p = await prepareText(db, { accountId: actor.schoolId, childFirstNames: [], day: indiaDate() }, 'exams.read_question_paper', {
    system: prompt.system(ask),
    messages: [{ role: 'user', content: prompt.user(ask), images: [{ mediaType: 'image/jpeg', base64: Buffer.from(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength).toString('base64') }] }],
    responseFormat: 'json',
    maxTokens: 12000, // a full page of Hindi choice questions is long
    temperature: 0,
  });
  return p.ok ? { ok: true, text: p.text } : { ok: false, reason: 'ai_off', why: 'no_provider' };
}

export type PaperAnswer = { ok: true; page: PaperPage } | { ok: false; reason: 'no_answer' };

export async function sendPaperRead(text: PreparedText, record: (save: (db: PoolClient) => Promise<void>) => Promise<void>, actor: Actor, ask: PaperAsk): Promise<PaperAnswer> {
  const sent = await text.send();
  const page = sent.result.ok ? parsePaperPage(sent.result.text) : null;
  await record(async (db) => {
    await sent.record(db);
    await writeAuditLog(db, {
      schoolId: actor.schoolId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      eventAction: PAPER_READ_EVENT,
      targetType: 'question_paper_page',
      afterState: {
        page: ask.page,
        pages: ask.pages,
        outcome: page ? page.page : sent.result.ok ? 'not_json' : 'failed',
        questions: page?.questions.length ?? 0,
        provider: sent.result.ok ? sent.result.provider : null,
        model: sent.result.ok ? sent.result.model : null,
      },
    });
  });
  return page ? { ok: true, page } : { ok: false, reason: 'no_answer' };
}
