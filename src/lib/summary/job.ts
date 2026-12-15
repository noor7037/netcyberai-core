import { NO_PERSON } from '@/lib/auth/db';
import { canWrite } from '@/lib/contracts/entitlements';
import { loadEntitlements } from '@/lib/frameworks/entitlements';
import { t, type Lang } from '@/lib/i18n';
import { callAreas } from '@/lib/mcp/activity';
import type { AsSchool } from '@/lib/jobs/school-context';
import { schoolOfJob } from '@/lib/jobs/school-context';
import type { JobHandler, JobQueue, Sql } from '@/lib/jobs/types';
import { appUrl } from '@/lib/site-config';
import { indiaDate } from '@/lib/time/india';
import { buildEveningSummary, isEmptySummary, type AssistantDay } from './evening';
import { dateWords, summarySections } from './words';

// THE EVENING SUMMARY EMAIL (C626, summary.evening). Each evening at 19:00 in India the database queues one job a school
// (the c626 migration). The job counts the school's day in the school's own session as its office sees it, with no
// person (./school-context.ts), then queues one 'email.send' per principal who has an email and has not turned it off.
//
//   - A school that became read-only or suspended after the job was queued gets nothing. A school with nothing to say
//     gets nothing. A principal who switched it off (users.evening_summary_email) gets nothing.
//   - ONE EMAIL A PRINCIPAL A DAY: the email job's key says school, day and person; a second run queues nothing new.
//   - No student is named: counts, class labels and the school's own words (src/lib/summary/evening.ts).
//   - WhatsApp: not yet (the template awaits Meta's approval). It would plug in here, beside the email, through the
//     send-gate's outbox, for a principal with a verified number and consent.

export const EVENING_JOB = 'summary.evening';

// What the connected assistants looked up in the 24 hours before `now`, from mcp_calls (which only the backend role
// reads): the count, how many were refused, and the areas of the school they touched. Never a question or an answer.
export async function assistantDay(db: Sql, schoolId: string, now: Date): Promise<AssistantDay> {
  const { rows } = await db.query(
    `select c.routes, c.outcome
       from mcp_calls c join mcp_grants g on g.grant_id = c.grant_id
      where c.school_id = $1 and g.school_id = $1 and c.created_at > $2::timestamptz - interval '24 hours' and c.created_at <= $2::timestamptz`,
    [schoolId, now.toISOString()]
  );
  const count = new Map<string, number>();
  for (const r of rows) for (const a of callAreas((r.routes as string[] | null) ?? [])) count.set(a, (count.get(a) ?? 0) + 1);
  return {
    lookups: rows.length,
    refused: rows.filter((r) => r.outcome === 'refused').length,
    areas: [...count.entries()].sort((x, y) => y[1] - x[1]).map(([area, c]) => ({ area: area as AssistantDay['areas'][number]['area'], count: c })),
  };
}

type Deps = {
  asSchool: AsSchool;
  platform: <T>(fn: (db: Sql) => Promise<T>) => Promise<T>;
  queue: JobQueue;
  // Reads the assistants' lookups; production passes a backend connection.
  assistants: (schoolId: string, now: Date) => Promise<AssistantDay | null>;
  now?: () => Date;
  onDone?: (schoolId: string, queued: number) => void;
};

export function eveningSummaryHandler(deps: Deps): JobHandler {
  return async (job) => {
    const now = (deps.now ?? (() => new Date()))();
    const today = indiaDate(now);
    const schoolId = schoolOfJob(job, 'date', today);
    const date = typeof job.payload.date === 'string' ? job.payload.date : today;

    const people = await deps.platform(async (db) => {
      const { rows } = await db.query(
        `select u.user_id, u.email, u.ui_language, s.name as school_name
           from users u join schools s on s.school_id = u.school_id
          where u.school_id = $1 and u.role = 'principal' and u.is_active and u.email is not null and u.evening_summary_email
          order by u.created_at, u.user_id`,
        [schoolId]
      );
      return rows as { user_id: string; email: string; ui_language: string | null; school_name: string }[];
    });
    if (people.length === 0) return deps.onDone?.(schoolId, 0);

    const assistants = await deps.assistants(schoolId, now).catch(() => null);
    const summary = await deps.asSchool(schoolId, EVENING_JOB, async (db) => {
      const entitlements = await loadEntitlements(db, schoolId);
      if (!canWrite(entitlements)) return null;
      return buildEveningSummary(db, schoolId, date, { userId: NO_PERSON, entitlements, assistants, now });
    });
    if (!summary || isEmptySummary(summary)) return deps.onDone?.(schoolId, 0);

    await deps.platform(async (db) => {
      for (const p of people) {
        const lang: Lang = p.ui_language === 'hi' ? 'hi' : 'en';
        const dateText = dateWords(lang, date);
        await deps.queue.enqueue(db, {
          type: 'email.send',
          idempotencyKey: `email.send:evening_summary:${schoolId}:${date}:${p.user_id}`,
          schoolId,
          payload: {
            to: [p.email],
            template: 'evening_summary',
            data: {
              lang,
              subject: t(lang, 'summary.email.subject', { school: p.school_name, date: dateText }),
              heading: t(lang, 'summary.email.heading', { date: dateText }),
              intro: t(lang, 'summary.email.intro', { school: p.school_name }),
              sections: summarySections(lang, summary).map((s) => ({ title: s.title, lines: s.lines.map((l) => l.text) })),
              openMyDay: t(lang, 'summary.email.openMyDay'),
              openSummary: t(lang, 'summary.email.openSummary'),
              myDayUrl: `${appUrl}/app/my-day`,
              summaryUrl: `${appUrl}/app/summary`,
              footer: t(lang, 'summary.email.footer'),
            },
          },
          maxAttempts: 4,
        });
      }
    });
    deps.onDone?.(schoolId, people.length);
  };
}
