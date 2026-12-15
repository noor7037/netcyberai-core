import type { TodayCard } from '@/lib/contracts/today-cards';
import { isMessageKey, t, tCount, type Lang, type MessageKey } from '@/lib/i18n';
import { LOW_ATTENDANCE_PERCENT, type EveningSummary } from './evening';

// The evening summary in a person's language (C626): the same sections for the page and the email. Every word is from
// the message files; every number is one the summary counted. A section with nothing to say is not made.

export type SummaryLine = { text: string; href?: string };
export type SummarySection = { id: 'today' | 'classes' | 'waiting' | 'assistants' | 'tickets' | 'tomorrow'; title: string; lines: SummaryLine[] };

// A My Day card in words (the page My Day uses the same message keys).
export function cardLine(lang: Lang, card: TodayCard): SummaryLine {
  const base = `today.${card.type}.${card.state}`;
  const values = { count: card.count, total: card.total ?? card.count, subject: card.subject ?? '' };
  const text = isMessageKey(base) ? t(lang, base, values) : tCount(lang, base, card.count, values);
  return { text, href: card.href };
}

const key = (k: string) => k as MessageKey;

export function summarySections(lang: Lang, s: EveningSummary): SummarySection[] {
  const out: SummarySection[] = [];
  const add = (id: SummarySection['id'], lines: SummaryLine[]) => {
    if (lines.length) out.push({ id, title: t(lang, key(`summary.section.${id}`)), lines });
  };

  const today: SummaryLine[] = [];
  if (s.attendance) {
    const a = s.attendance;
    today.push({
      text: a.marked > 0 ? t(lang, 'summary.attendance', { saved: a.classesSaved, classes: a.classes, present: a.present, marked: a.marked, absent: a.absent }) : t(lang, 'summary.attendance.none', { classes: a.classes }),
      href: '/app/attendance',
    });
  }
  if (s.staff) today.push({ text: t(lang, 'summary.staff', { present: s.staff.present, recorded: s.staff.recorded }), href: '/app/staff' });
  if (s.homeworkSet) today.push({ text: tCount(lang, 'summary.homework', s.homeworkSet), href: '/app/homework' });
  for (const c of s.cards.today) today.push(cardLine(lang, c));
  add('today', today);

  const classes: SummaryLine[] = [];
  if (s.classes.unsaved.length) classes.push({ text: t(lang, 'summary.classes.unsaved', { labels: s.classes.unsaved.join(', ') }), href: '/app/attendance' });
  if (s.classes.low.length) classes.push({ text: t(lang, 'summary.classes.low', { limit: LOW_ATTENDANCE_PERCENT, labels: s.classes.low.map((c) => `${c.label} (${c.percent}%)`).join(', ') }), href: '/app/attendance' });
  add('classes', classes);

  const waiting: SummaryLine[] = [];
  if (s.changesWaiting) waiting.push({ text: tCount(lang, 'summary.changes', s.changesWaiting), href: '/app/ask#changes' });
  for (const c of [...s.cards.waiting, ...s.cards.needs]) waiting.push(cardLine(lang, c));
  add('waiting', waiting);

  if (s.assistants) {
    const a = s.assistants;
    const lines: SummaryLine[] = [{ text: tCount(lang, 'summary.assistants.lookups', a.lookups), href: '/app/account?tab=assistants' }];
    if (a.refused) lines.push({ text: tCount(lang, 'summary.assistants.refused', a.refused) });
    const areas = a.areas.map((x) => (isMessageKey(`module.${x.area}`) ? t(lang, key(`module.${x.area}`)) : x.area));
    if (areas.length) lines.push({ text: t(lang, 'summary.assistants.areas', { areas: areas.join(', ') }) });
    add('assistants', lines);
  }

  if (s.tickets) {
    const lines: SummaryLine[] = [];
    if (s.tickets.opened) lines.push({ text: tCount(lang, 'summary.tickets.opened', s.tickets.opened), href: '/app/help/ticket' });
    if (s.tickets.answered) lines.push({ text: tCount(lang, 'summary.tickets.answered', s.tickets.answered), href: '/app/help/ticket' });
    add('tickets', lines);
  }

  add('tomorrow', s.cards.tomorrow.map((c) => cardLine(lang, c)));
  return out;
}

// The date the way the person reads it ("15 December 2026").
export function dateWords(lang: Lang, isoDate: string): string {
  return new Date(`${isoDate}T12:00:00+05:30`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
}
