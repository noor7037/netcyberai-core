import { onRollOn } from '@/lib/students/on-roll';
import type { SchoolEntitlements } from '@/lib/contracts/entitlements';
import { placeOf, type TodayCard, type TodaySql } from '@/lib/contracts/today-cards';
import type { SchoolRole } from '@/lib/contracts/modules';
import { classLabel } from '@/lib/frameworks/class-label';
import { classOrderSql } from '@/lib/classes/class-order';
import { loadMyDay } from '@/lib/today/cards';
import type { AreaId } from '@/lib/mcp/activity-words';

// The evening school summary (C626): one reading of the school for the principal, from its own records, in the caller's
// own tenant context (row-level security decides what is counted; another school's rows never are).
//
//   - The core is My Day's cards for the role (src/lib/today/cards.ts), not counted again here. What My Day does not say
//     is counted below: attendance by class, staff present, homework set, changes waiting, tickets.
//   - Every number is a count of real rows. A section with nothing to say is left out; a part that cannot be computed
//     is left out too (each runs behind its own savepoint), never filled in.
//   - NO PERSON IS NAMED. It leaves the app by email: counts, class labels and the school's own words only.
//   - The assistants' lookups live in a table the school's session cannot read (mcp_calls); the caller reads them
//     another way and passes them in (./job.ts, assistantDay).

// A class whose marked students were present (or late) less than this share is called out.
export const LOW_ATTENDANCE_PERCENT = 75;

const SUBJECT_OK: readonly TodayCard['type'][] = ['money-in-today', 'tomorrow-ptm', 'tomorrow-events', 'tomorrow-holiday'];

export type AssistantDay = { lookups: number; refused: number; areas: { area: AreaId; count: number }[] };

export type EveningSummary = {
  date: string;
  attendance: { classes: number; classesSaved: number; students: number; marked: number; present: number; absent: number } | null;
  staff: { present: number; recorded: number } | null;
  homeworkSet: number | null;
  // Class labels only.
  classes: { unsaved: string[]; low: { label: string; percent: number }[] };
  // From the cards: what needs the person now, what waits for their decision, what is done or informs, and tomorrow.
  cards: { needs: TodayCard[]; waiting: TodayCard[]; today: TodayCard[]; tomorrow: TodayCard[] };
  changesWaiting: number | null;
  tickets: { opened: number; answered: number } | null;
  assistants: AssistantDay | null;
  // Parts that could not be worked out, so the page can say that something is missing.
  failed: number;
};

type Opts = { role?: SchoolRole; userId: string; entitlements: SchoolEntitlements; assistants?: AssistantDay | null; now?: Date };

const n = (v: unknown) => Number(v ?? 0);

export async function buildEveningSummary(db: TodaySql, schoolId: string, date: string, opts: Opts): Promise<EveningSummary> {
  const now = opts.now ?? new Date();
  const since = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
  let failed = 0;
  const part = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
    try {
      await db.query('savepoint summary_part');
      const v = await fn();
      await db.query('release savepoint summary_part');
      return v;
    } catch (err) {
      await db.query('rollback to savepoint summary_part').catch(() => undefined);
      console.error('[summary] a part could not be computed', name, err instanceof Error ? err.name : 'error');
      failed += 1;
      return null;
    }
  };

  const day = await loadMyDay(db, { schoolId, userId: opts.userId, role: opts.role ?? 'principal' }, opts.entitlements);
  failed += day.failed;
  // A card's own words for what it is about (`subject`) are kept only where they are the school's own event titles or a money total;
  // anything else (a person's name on a teacher's card) never leaves the app.
  const cards = day.cards.filter((c) => c.type !== 'done-today').map((c) => (c.subject && !SUBJECT_OK.includes(c.type) ? { ...c, subject: undefined } : c));
  const sorted = {
    needs: cards.filter((c) => c.state === 'todo' && placeOf(c) === 'now'),
    waiting: cards.filter((c) => c.state === 'todo' && placeOf(c) === 'waiting'),
    tomorrow: cards.filter((c) => placeOf(c) === 'later'),
    today: cards.filter((c) => c.state === 'done' && placeOf(c) !== 'later'),
  };

  // Attendance by class, for the day asked. A class with no student does not count; a Sunday or a school holiday
  // has no "not saved".
  const school = await part('attendance', async () => {
    const { rows } = await db.query(
      `select c.name, c.section, count(s.student_id) as active, count(a.student_id) as marked,
              count(a.student_id) filter (where a.status in ('present', 'late')) as present,
              count(a.student_id) filter (where a.status = 'absent') as absent
         from classes c
         join students s on s.school_id = c.school_id and s.class_id = c.class_id and ${onRollOn('s', '$2::date')}
         left join attendance a on a.school_id = s.school_id and a.student_id = s.student_id and a.date = $2::date
        where c.school_id = $1
        group by c.class_id, c.name, c.section
        order by ${classOrderSql('c')}, c.class_id`,
      [schoolId, date]
    );
    const off = n((await db.query(`select (extract(dow from $2::date) = 0 or exists (select 1 from school_holidays where school_id = $1 and holiday_date = $2::date))::int as off`, [schoolId, date])).rows[0]?.off) === 1;
    return { rows, off };
  });
  let attendance: EveningSummary['attendance'] = null;
  const classes: EveningSummary['classes'] = { unsaved: [], low: [] };
  if (school && school.rows.length > 0 && !school.off) {
    const saved = school.rows.filter((r) => n(r.marked) > 0);
    attendance = {
      classes: school.rows.length,
      classesSaved: saved.length,
      students: school.rows.reduce((s, r) => s + n(r.active), 0),
      marked: saved.reduce((s, r) => s + n(r.marked), 0),
      present: saved.reduce((s, r) => s + n(r.present), 0),
      absent: saved.reduce((s, r) => s + n(r.absent), 0),
    };
    for (const r of school.rows) {
      const label = classLabel(r.name as string | null, r.section as string | null) ?? '';
      if (!label) continue;
      if (n(r.marked) === 0) classes.unsaved.push(label);
      else {
        const percent = Math.round((100 * n(r.present)) / n(r.marked));
        if (percent < LOW_ATTENDANCE_PERCENT) classes.low.push({ label, percent });
      }
    }
    if (attendance.marked === 0) attendance = { ...attendance, present: 0, absent: 0 };
  }

  const staff = await part('staff', async () => {
    const { rows } = await db.query(`select count(*) filter (where status in ('present', 'late')) as present, count(*) as recorded from staff_presence_days where school_id = $1 and on_date = $2::date`, [schoolId, date]);
    return n(rows[0]?.recorded) > 0 ? { present: n(rows[0].present), recorded: n(rows[0].recorded) } : null;
  });

  const homeworkSet = await part('homework', async () => {
    const { rows } = await db.query(
      `select count(*) as c from homework where school_id = $1 and created_at >= $2::date::timestamp at time zone 'Asia/Kolkata' and created_at < ($2::date + 1)::timestamp at time zone 'Asia/Kolkata'`,
      [schoolId, date]
    );
    return n(rows[0]?.c) > 0 ? n(rows[0].c) : null;
  });

  const changesWaiting = await part('changes', async () => {
    const { rows } = await db.query(`select count(*) as c from agent_requests where school_id = $1 and status = 'ready'`, [schoolId]);
    return n(rows[0]?.c) > 0 ? n(rows[0].c) : null;
  });

  const tickets = await part('tickets', async () => {
    const { rows } = await db.query(
      `select (select count(*) from support_tickets where school_id = $1 and created_at > $2::timestamptz) as opened,
              (select count(distinct ticket_id) from support_ticket_messages where school_id = $1 and author_side = 'platform' and created_at > $2::timestamptz) as answered`,
      [schoolId, since]
    );
    const opened = n(rows[0]?.opened);
    const answered = n(rows[0]?.answered);
    return opened + answered > 0 ? { opened, answered } : null;
  });

  const assistants = opts.assistants && opts.assistants.lookups > 0 ? opts.assistants : null;
  return {
    date,
    attendance,
    staff,
    homeworkSet,
    classes: { unsaved: classes.unsaved.slice(0, 12), low: classes.low.slice(0, 12) },
    cards: sorted,
    changesWaiting,
    tickets,
    assistants,
    failed,
  };
}

// Nothing at all to say: the email is not sent, and the page says so.
export function isEmptySummary(s: EveningSummary): boolean {
  return !s.attendance && !s.staff && !s.homeworkSet && !s.classes.unsaved.length && !s.classes.low.length && !s.changesWaiting && !s.tickets && !s.assistants && !Object.values(s.cards).some((c) => c.length);
}
