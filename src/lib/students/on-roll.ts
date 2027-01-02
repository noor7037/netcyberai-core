import { INDIA_TODAY_SQL } from '@/lib/time/india';

// Who was on a class's roll on one day (C700). A child who leaves later was on it that day, so a past day's totals do not
// change when they leave: on the roll now, or their last day is that day or after it; not before they joined (when that
// is known), and not in the days between leaving and coming back. A mark saved for the day always counts the child.
// `s` is the students row's alias; `day` is a date parameter or expression.
const marked = (s: string, day: string) => `exists (select 1 from attendance m where m.school_id = ${s}.school_id and m.student_id = ${s}.student_id and m.date = ${day})`;
const here = (s: string, day: string, lastDay: string) =>
  `((${s}.joined_on is null or ${s}.joined_on <= ${day})
        and ((${s}.status in ('active', 'pending_consent') and not public.student_away_on(${s}.student_id, ${day})) or ${lastDay}))`;

// Who is listed and asked for a mark. A child whose last day is today, with no mark yet, is not asked for one.
export const onRollOn = (s: string, day: string) =>
  `(${marked(s, day)} or ${here(s, day, `${s}.left_on > ${day} or (${s}.left_on = ${day} and ${day} < ${INDIA_TODAY_SQL})`)})`;
// Whose mark is kept when one arrives: the last day too, for a phone that sends after the office marked the child as left.
export const mayBeMarkedOn = (s: string, day: string) => `(${marked(s, day)} or ${here(s, day, `${s}.left_on >= ${day}`)})`;
