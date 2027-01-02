import { coverageTable } from '@/lib/academics/coverage';
import { classOrderSql } from '@/lib/classes/class-order';
import { isModuleEnabled, type SchoolEntitlements } from '@/lib/contracts/entitlements';
import type { ModuleId, SchoolRole } from '@/lib/contracts/modules';
import { ENTRIES_WITH_PAID, feeIsOverdueSql, feeIsPendingSql, INDIA_TODAY_SQL } from '@/lib/fees/overdue';
import { classLabel } from '@/lib/frameworks/class-label';
import { AGE_BUCKETS, ageBucket, collectionRate, homeworkShares, lastMonths, slippingChildren, syllabusPace, weekdayPattern, type AgeBucket, type HomeworkRow, type LoadRow, type Pace, type Share, type Slipping, type WeekdayPattern } from './office-rules';
import type { DashboardTab } from './range';
import type { FactRange, InsightsSql } from './types';

// The dashboard's new insights (C578 school b), each read from the school's own rows in the reader's own tenant
// transaction (row level security decides what is seen; every query still names the school). Only the office
// asks for these. Each runs behind its own savepoint, as the facts do (load.ts): one that cannot be read is left
// out and counted in `failed`, never drawn as a zero. A figure with nothing behind it is null or an empty list,
// and the screen says "nothing recorded" for it. The rules are in office-rules.ts.

const n = (v: unknown) => Number(v ?? 0);
const OFFICE: readonly SchoolRole[] = ['principal', 'school_admin'];

export type FeeForecast = { dueNext30: { minor: number; count: number }; months: { key: string; billed: number; paid: number; rate: number | null }[]; overdueByAge: { bucket: AgeBucket; minor: number; count: number }[] };
export type ExamSpread = { examName: string; classId: string; className: string; subjectName: string; children: number; mean: number; bands: Record<string, number> };
export type ParentReach = { classId: string; className: string; messages: number; delivered: number; read: number; pulses: number; replies: number };
export type SyllabusPace = { elapsedPercent: number | null; classes: Pace[] };
export type HomeworkInsight = { school: Share; bySubject: Share[]; byTeacher: Share[] };
export type OfficeInsights = {
  // Always read (the top row): homework done, for the days and for the days before them.
  homework?: HomeworkInsight;
  homeworkBefore?: Share;
  // `seen`: how many weekly figures were read at all (none: nothing was marked in the four weeks).
  slipping?: { listed: Slipping[]; total: number; seen: number };
  weekdays?: WeekdayPattern;
  fees?: FeeForecast;
  pace?: SyllabusPace;
  exams?: ExamSpread[];
  reach?: ParentReach[];
  teacherLoad?: LoadRow[];
  failed: number;
};

type Who = { schoolId: string; role: SchoolRole; today: string; range: FactRange; previous: FactRange; tab: DashboardTab; entitlements: SchoolEntitlements };

// ---- The reads ----------------------------------------------------------------------------------------------------

async function homeworkRows(db: InsightsSql, schoolId: string, range: FactRange): Promise<HomeworkRow[]> {
  const { rows } = await db.query(
    `select h.subject_id, s.name as subject_name, h.created_by as teacher_id, u.display_name as teacher_name,
            count(*) filter (where hs.done)::int as done, count(*)::int as checked
       from homework_targets t
       join homework h on h.school_id = t.school_id and h.homework_id = t.homework_id
       join subjects s on s.school_id = h.school_id and s.subject_id = h.subject_id
       join users u on u.school_id = h.school_id and u.user_id = h.created_by
       join homework_status hs on hs.school_id = t.school_id and hs.target_id = t.target_id
       join students st on st.school_id = hs.school_id and st.student_id = hs.student_id and st.class_id = t.class_id and st.status in ('active', 'pending_consent')
      where t.school_id = $1 and t.due_date between $2::date and $3::date
      group by h.subject_id, s.name, h.created_by, u.display_name`,
    [schoolId, range.from, range.to]
  );
  return rows.map((r) => ({ subject_id: r.subject_id as string, subject_name: r.subject_name as string, teacher_id: r.teacher_id as string, teacher_name: r.teacher_name as string, done: n(r.done), checked: n(r.checked) }));
}

async function slipping(db: InsightsSql, schoolId: string, today: string) {
  const { rows } = await db.query(
    `select a.student_id, st.name, c.name as class_name, c.section as class_section, (($2::date - a.date) / 7)::int as wk,
            count(*) filter (where a.status in ('present', 'late'))::int as present, count(*) filter (where a.status in ('present', 'late', 'absent'))::int as counted
       from attendance a
       join students st on st.school_id = a.school_id and st.student_id = a.student_id and st.status = 'active'
       left join classes c on c.school_id = st.school_id and c.class_id = st.class_id
      where a.school_id = $1 and a.date between $2::date - 27 and $2::date
      group by a.student_id, st.name, c.name, c.section, wk`,
    [schoolId, today]
  );
  const weeks = rows.map((r) => ({ student_id: r.student_id as string, name: r.name as string, class_name: (r.class_name as string | null) ?? null, class_section: (r.class_section as string | null) ?? null, wk: n(r.wk), present: n(r.present), counted: n(r.counted) }));
  return { ...slippingChildren(weeks), seen: weeks.length };
}

async function weekdays(db: InsightsSql, schoolId: string, range: FactRange): Promise<WeekdayPattern> {
  const { rows } = await db.query(
    `select c.class_id, c.name as class_name, c.section as class_section, extract(isodow from a.date)::int as weekday,
            count(*) filter (where a.status in ('present', 'late'))::int as present, count(*)::int as marked
       from attendance a join classes c on c.school_id = a.school_id and c.class_id = a.class_id
      where a.school_id = $1 and a.date between $2::date and $3::date
      group by c.class_id, c.name, c.grade, c.section, weekday
      order by ${classOrderSql('c')}, c.class_id, weekday`,
    [schoolId, range.from, range.to]
  );
  return weekdayPattern(rows.map((r) => ({ class_id: r.class_id as string, class_name: r.class_name as string, class_section: (r.class_section as string | null) ?? null, weekday: n(r.weekday), present: n(r.present), marked: n(r.marked) })));
}

async function feeForecast(db: InsightsSql, schoolId: string, today: string): Promise<FeeForecast> {
  const next = (await db.query(
    `select coalesce(sum(x.amount_minor - x.paid), 0) as minor, count(*)::int as count
       from (${ENTRIES_WITH_PAID}) x
      where ${feeIsPendingSql('x.')} and x.amount_minor > x.paid and x.due_date between $2::date and $2::date + 30`,
    [schoolId, today]
  )).rows[0];
  const months = lastMonths(today, 6);
  const billed = (await db.query(
    `select to_char(x.due_date, 'YYYY-MM') as month, coalesce(sum(x.amount_minor), 0) as billed, coalesce(sum(x.paid), 0) as paid
       from (${ENTRIES_WITH_PAID}) x
      where x.status::text <> 'waived' and x.due_date between $2::date and $3::date
      group by 1`,
    [schoolId, months[0].from, today]
  )).rows;
  const bill = new Map(billed.map((r) => [r.month as string, { billed: n(r.billed), paid: n(r.paid) }]));
  const aged = (await db.query(
    `select (${INDIA_TODAY_SQL} - x.due_date)::int as days, x.amount_minor - x.paid as balance
       from (${ENTRIES_WITH_PAID}) x where ${feeIsOverdueSql('x.')} and x.amount_minor > x.paid`,
    [schoolId]
  )).rows;
  const buckets = new Map<AgeBucket, { minor: number; count: number }>(AGE_BUCKETS.map((b) => [b, { minor: 0, count: 0 }]));
  for (const r of aged) {
    const own = buckets.get(ageBucket(Math.max(0, n(r.days))))!;
    own.minor += n(r.balance);
    own.count += 1;
  }
  return {
    dueNext30: { minor: n(next?.minor), count: n(next?.count) },
    months: months.map((m) => ({ key: m.key, billed: bill.get(m.key)?.billed ?? 0, paid: bill.get(m.key)?.paid ?? 0, rate: collectionRate(bill.get(m.key)?.paid ?? 0, bill.get(m.key)?.billed ?? 0) })),
    overdueByAge: AGE_BUCKETS.map((bucket) => ({ bucket, ...buckets.get(bucket)! })),
  };
}

async function pace(db: InsightsSql, who: Who): Promise<SyllabusPace> {
  const table = await coverageTable(db as never, who.schoolId, who.role, who.today);
  return { elapsedPercent: table.elapsedPercent, classes: syllabusPace(table.rows, table.elapsedPercent) };
}

// The latest exam published for each class (a publication in force), a class and subject at a time: how many
// children have a score in every component of the paper, their mean percent, and how many fall in each band.
// Absent and exempt are not marks and are left out; so is a child with a component still empty.
async function examSpread(db: InsightsSql, schoolId: string): Promise<ExamSpread[]> {
  const { rows } = await db.query(
    `with pub as (
       select distinct on (p.class_id) p.exam_id, p.class_id, e.name as exam_name
         from exam_publications p join exams e on e.school_id = p.school_id and e.exam_id = p.exam_id
        where p.school_id = $1 and p.reopened_at is null
        order by p.class_id, p.published_at desc),
     child as (
       select pub.exam_name, pub.class_id, pa.subject_id, m.student_id,
              sum(m.score) filter (where m.kind = 'score') as got, count(*) filter (where m.kind = 'score') as scored,
              jsonb_array_length(pa.components) as parts,
              (select sum((c ->> 'max')::numeric) from jsonb_array_elements(pa.components) c) as top
         from exam_papers pa
         join pub on pub.exam_id = pa.exam_id and pub.class_id = pa.class_id
         join marks m on m.school_id = pa.school_id and m.paper_id = pa.paper_id
        where pa.school_id = $1
        group by pub.exam_name, pub.class_id, pa.subject_id, m.student_id, pa.paper_id, pa.components),
     pct as (select exam_name, class_id, subject_id, got / top * 100 as p from child where scored = parts and top > 0)
     select pct.exam_name, pct.class_id, c.name as class_name, c.section as class_section, s.name as subject_name,
            count(*)::int as children, avg(p) as mean,
            count(*) filter (where p < 35)::int as under35, count(*) filter (where p >= 35 and p < 50)::int as b35,
            count(*) filter (where p >= 50 and p < 65)::int as b50, count(*) filter (where p >= 65 and p < 80)::int as b65, count(*) filter (where p >= 80)::int as b80
       from pct
       join classes c on c.school_id = $1 and c.class_id = pct.class_id
       join subjects s on s.school_id = $1 and s.subject_id = pct.subject_id
      group by pct.exam_name, pct.class_id, c.name, c.grade, c.section, s.name
      order by ${classOrderSql('c')}, s.name
      limit 400`,
    [schoolId]
  );
  return rows.map((r) => ({ examName: r.exam_name as string, classId: r.class_id as string, className: classLabel(r.class_name as string, (r.class_section as string | null) ?? null) ?? (r.class_name as string), subjectName: r.subject_name as string, children: n(r.children), mean: Math.round(n(r.mean) * 10) / 10, bands: { under35: n(r.under35), '35to49': n(r.b35), '50to64': n(r.b50), '65to79': n(r.b65), '80up': n(r.b80) } }));
}

// Messages to the families of a class's children (the message log's student, on the class roll now): sent out,
// delivered (delivered or read), read; and the Daily Pulse messages sent for the class with the replies to them.
// A message not tied to a child is not in any class's row.
async function parentReach(db: InsightsSql, schoolId: string, range: FactRange): Promise<ParentReach[]> {
  const msgs = (await db.query(
    `select st.class_id, count(*)::int as messages,
            count(*) filter (where l.status::text in ('delivered', 'read'))::int as delivered, count(*) filter (where l.status::text = 'read')::int as "read"
       from communication_log l join students st on st.school_id = l.school_id and st.student_id = l.student_id
      where l.school_id = $1 and st.class_id is not null and l.status::text not in ('queued', 'uncertain', 'failed', 'withdrawn') and l.status::text not like 'blocked_%'
        and (l.created_at at time zone 'Asia/Kolkata')::date between $2::date and $3::date
      group by st.class_id`,
    [schoolId, range.from, range.to]
  )).rows;
  const pulses = (await db.query(
    `select m.class_id, count(*)::int as pulses, coalesce(sum((select count(*) from pulse_response_log r where r.school_id = m.school_id and r.pulse_id = m.pulse_id)), 0)::int as replies
       from pulse_messages m where m.school_id = $1 and m.status = 'sent' and m.sent_on between $2::date and $3::date group by m.class_id`,
    [schoolId, range.from, range.to]
  )).rows;
  const ids = [...new Set([...msgs.map((r) => r.class_id as string), ...pulses.map((r) => r.class_id as string)])];
  if (ids.length === 0) return [];
  const classes = (await db.query(`select c.class_id, c.name, c.section from classes c where c.school_id = $1 and c.class_id = any($2::uuid[]) order by ${classOrderSql('c')}, c.class_id`, [schoolId, ids])).rows;
  const m = new Map(msgs.map((r) => [r.class_id as string, r]));
  const p = new Map(pulses.map((r) => [r.class_id as string, r]));
  return classes.map((c) => ({ classId: c.class_id as string, className: classLabel(c.name as string, (c.section as string | null) ?? null) ?? (c.name as string), messages: n(m.get(c.class_id as string)?.messages), delivered: n(m.get(c.class_id as string)?.delivered), read: n(m.get(c.class_id as string)?.read), pulses: n(p.get(c.class_id as string)?.pulses), replies: n(p.get(c.class_id as string)?.replies) }));
}

// Periods a week from the timetable, and the covers each took in the days.
async function teacherLoad(db: InsightsSql, schoolId: string, range: FactRange): Promise<LoadRow[]> {
  const { rows } = await db.query(
    `select u.user_id as teacher_id, u.display_name as name,
            (select count(*) from timetable_entries e where e.school_id = u.school_id and e.teacher_user_id = u.user_id)::int as periods,
            (select count(*) from substitutions s where s.school_id = u.school_id and s.substitute_user_id = u.user_id and s.status = 'assigned' and s.on_date between $2::date and $3::date)::int as covers
       from users u
      where u.school_id = $1 and u.is_active
        and (exists (select 1 from timetable_entries e where e.school_id = u.school_id and e.teacher_user_id = u.user_id)
          or exists (select 1 from substitutions s where s.school_id = u.school_id and s.substitute_user_id = u.user_id and s.status = 'assigned' and s.on_date between $2::date and $3::date))
      order by u.display_name, u.user_id`,
    [schoolId, range.from, range.to]
  );
  return rows.map((r) => ({ teacher_id: r.teacher_id as string, name: r.name as string, periods: n(r.periods), covers: n(r.covers) }));
}

// ---- The load -----------------------------------------------------------------------------------------------------

// What a tab needs, and what the top row needs on every tab (homework done). Run as the reader, one savepoint
// each; a module the school has off is not read.
export async function loadOfficeInsights(db: InsightsSql, who: Who): Promise<OfficeInsights> {
  const out: OfficeInsights = { failed: 0 };
  if (!OFFICE.includes(who.role)) return out;
  const on = (id: ModuleId) => isModuleEnabled(who.entitlements, id);
  const run = async (name: string, load: () => Promise<void>) => {
    try {
      await db.query('savepoint office_insight');
      await load();
      await db.query('release savepoint office_insight');
    } catch (err) {
      await db.query('rollback to savepoint office_insight').catch(() => undefined);
      console.error('[insights] an insight could not be read', name, err instanceof Error ? err.name : 'error');
      out.failed += 1;
    }
  };
  if (on('homework')) {
    await run('homework', async () => {
      const [now, before] = [await homeworkRows(db, who.schoolId, who.range), await homeworkRows(db, who.schoolId, who.previous)];
      out.homework = homeworkShares(now);
      out.homeworkBefore = homeworkShares(before).school;
    });
  }
  const tab = who.tab;
  if (tab === 'today' && on('attendance')) await run('slipping', async () => void (out.slipping = await slipping(db, who.schoolId, who.today)));
  if (tab === 'learning') {
    if (on('attendance')) await run('weekdays', async () => void (out.weekdays = await weekdays(db, who.schoolId, who.range)));
    if (on('academics')) await run('pace', async () => void (out.pace = await pace(db, who)));
    if (on('exams')) await run('exams', async () => void (out.exams = await examSpread(db, who.schoolId)));
  }
  if (tab === 'money' && on('fees')) await run('fees', async () => void (out.fees = await feeForecast(db, who.schoolId, who.today)));
  if (tab === 'parents' && on('communication')) await run('reach', async () => void (out.reach = await parentReach(db, who.schoolId, who.range)));
  if (tab === 'staff' && on('timetable')) await run('teacher load', async () => void (out.teacherLoad = await teacherLoad(db, who.schoolId, who.range)));
  return out;
}
