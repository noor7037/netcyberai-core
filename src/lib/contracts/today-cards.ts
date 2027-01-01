import type { ModuleId, SchoolRole } from './modules';

// "My Day" (docs/19 rule 2, C136): the home a person lands on, with today's
// work first and one tap to each. Every module contributes its own "today"
// cards through this one contract; the home never keeps a list of its own.
//
// A card carries facts, never sentences and never an invented number:
// `count` and `total` are computed from the school's own records, under the
// person's own row-level security. The screen says them in the person's
// language (message keys `today.<type>.<state>…`). A provider with nothing
// to say returns no card; a home with no card shows an honest empty state.

export const TODAY_CARD_TYPES = [
  'attendance-class', 'attendance-school', 'attendance-requests', 'followups-open', 'homework-to-check', 'consent-waiting', 'fees-due-today', 'fees-overdue', 'payments-to-verify', 'promises-due', 'replies-waiting', 'complaints-overdue', 'complaints-new', 'tickets-waiting', 'messages-held', 'timetable-today',
  // --- P5 (docs/26): one block a slice. A slice's lines go between its own two marker lines, nowhere else. ---
  // p5-8a begin
  // p5-8a end
  // p5-8b begin
  'leave-waiting',
  // p5-8b end
  // p5-8c begin
  'covers-today', 'periods-uncovered', 'covers-not-needed',
  // p5-8c end
  // p5-8d begin
  // p5-8d end
  // p5-8e begin
  // p5-8e end
  // p5-8f begin
  // p5-8f end
  // p5-8g begin
  // p5-8g end
  // p5-8h begin
  // p5-8h end
  // p5-8i begin
  // p5-8i end
  // p5-8j begin
  'flags-no-action', 'flags-own-classes',
  // p5-8j end
  // c210-rls begin
  // c210-rls end
  // c210-leave begin
  'covers-released',
  // c210-leave end
  // c210-jobs begin
  'checkup-attention', 'checkup-not-run',
  // c210-jobs end
  // c210-ui begin
  // c210-ui end
  // p6-9a begin
  'grading-scheme',
  // p6-9a end
  // p6-9b begin
  'marks-to-enter',
  // p6-9b end
  // p6-9c begin
  'results-ready', 'results-untold',
  // p6-9c end
  // p6-9d begin
  // p6-9d end
  // p6-9e begin
  // p6-9e end
  // p6-9f begin
  // p6-9f end
  // c212-pricing begin
  // c212-pricing end
  // p7-10a begin
  'admissions-follow-up',
  // p7-10a end
  // p7-10b begin
  'data-check-answers',
  // p7-10b end
  // p7-10c begin
  'rte-claims-unpaid',
  // p7-10c end
  // p7-10d begin
  'qualifications-ending',
  // p7-10d end
  // p7-10e begin
  // p7-10e end
  // p7-10f begin
  'timetable-draft',
  // p7-10f end
  // p7-10g begin
  'setup-checklist',
  // p7-10g end
  // c224 begin
  // c224 end
  // c225 begin
  // c225 end
  // c226 begin
  // c226 end
  // c570 begin
  'automation-absent-streak',
  // c570 end
  // c578 school a begin
  'notices-waiting', 'certificates-waiting', 'money-in-today', 'tomorrow-exams', 'tomorrow-ptm', 'tomorrow-events', 'tomorrow-holiday', 'done-today',
  // c578 school a end
  // c686 begin
  'lessons-today',
  // c686 end
] as const;
export type TodayCardType = (typeof TODAY_CARD_TYPES)[number];

export type TodayCard = {
  // Unique on the page: the type, plus what it is about when there are several.
  id: string;
  type: TodayCardType;
  moduleId: ModuleId;
  // todo: work is waiting. done: today's work of this kind is finished.
  state: 'todo' | 'done';
  // How many are waiting (todo) or were done (done). Computed.
  count: number;
  // Out of how many, where that is known (students in a class).
  total?: number;
  // A name the card is about (a class), shown as it is: a name, not words.
  subject?: string;
  // One tap opens the place where the work is done.
  href: string;
  // marks-to-enter only (W14-D): how many marked scripts of those papers wait for the teacher's approval in the AI
  // review; the card then opens that review. Absent when there are none.
  approval?: number;
  // When the oldest of the waiting records was made (an ISO time), so the line can say how long it has waited. Absent
  // where the records have no created time.
  since?: string;
};

// What a provider is told about the person.
// `sunday`: today is a Sunday in India (worked out once for all providers).
export type TodayContext = { schoolId: string; userId: string; role: SchoolRole; sunday: boolean };

// A minimal SQL client: the caller's own tenant-context transaction.
export type TodaySql = { query: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export type TodayProvider = {
  type: TodayCardType;
  // The module the card belongs to: switched off, the card is not computed
  // and does not appear (docs/19 rule 7).
  moduleId: ModuleId;
  // Whose day this is part of.
  roles: readonly SchoolRole[];
  load: (db: TodaySql, ctx: TodayContext) => Promise<TodayCard[]>;
};

export type MyDay = {
  // Waiting first, in the providers' order; then what is done.
  cards: TodayCard[];
  // How many cards are waiting: "3 things need you today".
  waiting: number;
};

export function arrangeMyDay(cards: readonly TodayCard[]): MyDay {
  const todo = cards.filter((c) => c.state === 'todo');
  return { cards: [...todo, ...cards.filter((c) => c.state === 'done')], waiting: todo.length };
}

// The three bands of My Day (C578): what this hour needs, what waits for this person's decision, and what is coming.
// A card's band follows from its type; a card that is finished (state done) sits in the quiet "done" list instead,
// except the cards that only inform (information, never work), which keep their band and are never counted as waiting.
export type MyDayBand = 'now' | 'waiting' | 'later';
export type MyDayPlace = MyDayBand | 'done';

const WAITING_TYPES: readonly TodayCardType[] = ['leave-waiting', 'attendance-requests', 'notices-waiting', 'certificates-waiting'];
const LATER_TYPES: readonly TodayCardType[] = ['timetable-today', 'tomorrow-exams', 'tomorrow-ptm', 'tomorrow-events', 'tomorrow-holiday'];
const INFO_TYPES: readonly TodayCardType[] = ['timetable-today', 'money-in-today', 'tomorrow-exams', 'tomorrow-ptm', 'tomorrow-events', 'tomorrow-holiday'];

export function bandOf(card: Pick<TodayCard, 'type'>): MyDayBand {
  return WAITING_TYPES.includes(card.type) ? 'waiting' : LATER_TYPES.includes(card.type) ? 'later' : 'now';
}

export const isInfoCard = (card: Pick<TodayCard, 'type'>): boolean => INFO_TYPES.includes(card.type);

export function placeOf(card: Pick<TodayCard, 'type' | 'state'>): MyDayPlace {
  if (card.type === 'done-today') return 'done';
  return card.state === 'done' && !isInfoCard(card) ? 'done' : bandOf(card);
}

// Whole minutes, hours or days a record has waited, in the largest unit that fits; null when the time is unknown or in the future.
export function waitedFor(since: string | undefined, now: Date): { unit: 'minute' | 'hour' | 'day'; value: number } | null {
  if (!since) return null;
  const ms = now.getTime() - new Date(since).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return { unit: 'minute', value: minutes };
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? { unit: 'hour', value: hours } : { unit: 'day', value: Math.floor(hours / 24) };
}
