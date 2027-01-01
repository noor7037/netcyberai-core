import Link from 'next/link';
import { ModuleIcon } from '@/components/app-ui/ModuleIcon';
import { Icon } from '@/components/visual/Icons';
import { moduleById } from '@/lib/contracts/modules';
import { isInfoCard, placeOf, waitedFor, type MyDay, type MyDayPlace, type TodayCard } from '@/lib/contracts/today-cards';
import { isMessageKey, t, tCount, type Lang, type MessageKey } from '@/lib/i18n';

// My Day (docs/19 rule 2, C136): today's work first, one tap each, in three bands (C578): Now (what this hour needs),
// Waiting for you (approvals, with how long each has waited) and Later (the rest of today and tomorrow). Each band is a
// list of lines that are one link each (C230-D); what is already done today follows, quieter. Every number on a card was counted
// from the school's own records for this person; with nothing to show, the
// screen says so plainly. Every word comes from the message files.

// A card's words. Countable cards have `.one` / `.other`; a card about one
// class has a single sentence with the class's name in it.
function words(lang: Lang, card: TodayCard): { title: string; detail: string | null } {
  const base = `today.${card.type}.${card.state}`;
  const values = { count: card.count, total: card.total ?? card.count, subject: card.subject ?? '' };
  const title = isMessageKey(base) ? t(lang, base, values) : tCount(lang, base, card.count, values);
  // The detail line: one sentence, or `.one` / `.other` chosen by the count its noun belongs to.
  const detailBase = `${base}.detail`;
  const detail = isMessageKey(detailBase) ? t(lang, detailBase, values) : isMessageKey(`${detailBase}.other`) ? tCount(lang, detailBase, card.count, values) : null;
  // Marked scripts waiting for approval in the AI review (W14-D) come before any other detail.
  const approval = card.approval && card.approval > 0 ? tCount(lang, 'today.marks-to-enter.approve', card.approval) : null;
  return { title, detail: approval ?? detail };
}

// One line of the day (C230-D redesign, after Linear's inbox): the module's mark, what is waiting and its detail,
// one action, and the info button for "Why this?" beside it rather than on a line of its own.
function waited(lang: Lang, since: string | undefined, now: Date): string | null {
  const w = waitedFor(since, now);
  if (!w) return null;
  return w.unit === 'minute' && w.value === 0 ? t(lang, 'myDay.waited.now') : tCount(lang, `myDay.waited.${w.unit}`, w.value);
}

function Card({ card, lang, now }: { card: TodayCard; lang: Lang; now: Date }) {
  const mod = moduleById(card.moduleId);
  const { title, detail } = words(lang, card);
  const waitedText = card.state === 'todo' ? waited(lang, card.since, now) : null;
  // A card that only informs (a receipt count, tomorrow's exam) is not "done": it keeps its action and no tick.
  const done = card.state === 'done' && !isInfoCard(card);
  if (card.type === 'done-today') {
    return (
      <li data-today-card={card.type} data-state={card.state} className="flex min-h-[56px] items-center gap-3 px-3 py-1.5">
        <ModuleIcon name={mod.icon} tone={mod.tone[0]} size="md" variant="soft" />
        <span className="min-w-0 flex-1 text-sm font-bold text-slate/80 md:text-base">{title}</span>
      </li>
    );
  }
  const why = `today.${card.type}.why`;
  const hasWhy = !done && isMessageKey(why);
  return (
    <li data-today-card={card.type} data-state={card.state} className="relative px-2 py-1.5">
      <Link
        href={card.href}
        className={`flex min-h-[56px] items-center gap-3 rounded-xl px-1 hover:bg-off-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${hasWhy ? 'pr-12' : ''}`}
      >
        <ModuleIcon name={mod.icon} tone={mod.tone[0]} size="md" variant={done ? 'soft' : 'solid'} />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-bold md:text-base ${done ? 'text-slate/80' : 'text-slate'}`}>{title}</span>
          {detail && <span className="block text-sm text-slate/70">{detail}</span>}
          {waitedText && <span data-waited className="block text-sm font-semibold text-slate/70">{waitedText}</span>}
        </span>
        {done ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald/10 px-3 py-1 text-sm font-semibold text-slate">
            <Icon name="check" className="h-4 w-4" aria-hidden="true" />
            {t(lang, 'myDay.doneMark')}
          </span>
        ) : (
          <span aria-hidden="true" className="hidden min-h-[40px] shrink-0 items-center gap-1 rounded-md bg-sapphire px-3 text-sm font-semibold text-white sm:inline-flex">
            {t(lang, `today.${card.type}.action` as MessageKey)}
            <Icon name="arrow" className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        {!done && <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate/70 sm:hidden" aria-hidden="true" />}
      </Link>
      {hasWhy && (
        <details className="text-sm text-slate [&>summary]:absolute [&>summary]:right-2 [&>summary]:top-[12px]">
          <summary title={t(lang, 'myDay.why')} className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full text-slate/70 hover:bg-slate/5 hover:text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal [&::-webkit-details-marker]:hidden">
            <Icon name="info" className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">{t(lang, 'myDay.why')}</span>
          </summary>
          <p className="mx-1 mb-1 mt-1 rounded-lg bg-off-white p-3">{t(lang, why)}</p>
        </details>
      )}
    </li>
  );
}

function Band({ id, title, cards, lang, now, quiet = false, className = '' }: { id: string; title: string; cards: TodayCard[]; lang: Lang; now: Date; quiet?: boolean; className?: string }) {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby={`my-day-${id}`} data-band={id} className={`flex flex-col gap-2 ${className}`}>
      <h2 id={`my-day-${id}`} className={quiet ? 'text-xs font-semibold uppercase tracking-wide text-slate/70' : 'text-lg font-extrabold text-slate'}>
        {title}
      </h2>
      <ul className={`flex flex-col divide-y divide-slate/10 rounded-2xl border border-slate/10 shadow-sm ${quiet ? 'bg-white/70' : 'bg-white'}`}>
        {cards.map((c) => (
          <Card key={c.id} card={c} lang={lang} now={now} />
        ))}
      </ul>
    </section>
  );
}

// `leaveHref` (C686): a person who asks the office for leave does it from here, in one tap, beside the count of the day.
// `summaryHref` (C688): the office reads the whole day on one page, the same words the evening email carries.
export function MyDayView({ day, lang, failed = 0, summaryHref, leaveHref, now = new Date() }: { day: MyDay; lang: Lang; failed?: number; summaryHref?: string; leaveHref?: string; now?: Date }) {
  const todo = day.cards.filter((c) => c.state === 'todo');
  const by = (place: MyDayPlace) => day.cards.filter((c) => placeOf(c) === place);
  const doneTitle = t(lang, todo.length === 0 ? 'myDay.allDone' : 'myDay.done');
  return (
    <div lang={lang} className="flex flex-col gap-5">
      {failed > 0 && (
        <p role="status" className="rounded-md bg-tangerine/10 px-3 py-2 text-sm text-slate">
          {t(lang, 'myDay.incomplete')}
        </p>
      )}

      {day.cards.length === 0 && failed === 0 && (
        <div role="status" className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-slate/20 bg-white p-5">
          <ModuleIcon name="check" tone="emerald" size="lg" />
          <p className="text-base font-bold text-slate">{t(lang, 'myDay.empty')}</p>
          <p className="max-w-prose text-sm text-slate/70">{t(lang, 'myDay.empty.hint')}</p>
        </div>
      )}

      {(todo.length > 0 || leaveHref) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          {todo.length > 0 && <p className="text-base font-bold text-slate">{tCount(lang, 'myDay.waiting', day.waiting)}</p>}
          {leaveHref && (
            <Link href={leaveHref} data-ask-leave className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate/20 bg-white px-4 text-sm font-semibold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire">
              {t(lang, 'myDay.askLeave')}
            </Link>
          )}
        </div>
      )}

      {/* One column on a phone (Now, Waiting, Later, Done); on a laptop Later stands on the right beside the rest. */}
      <div className={`flex flex-col gap-5 ${by('later').length > 0 ? 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6' : 'lg:max-w-3xl'}`}>
        <Band id="now" title={t(lang, 'myDay.band.now')} cards={by('now')} lang={lang} now={now} className="lg:col-start-1" />
        <Band id="waiting" title={t(lang, 'myDay.band.waiting')} cards={by('waiting')} lang={lang} now={now} className="lg:col-start-1" />
        <Band id="later" title={t(lang, 'myDay.band.later')} cards={by('later')} lang={lang} now={now} className="lg:col-start-2 lg:row-start-1 lg:row-span-3" />
        <Band id="done" title={doneTitle} cards={by('done')} lang={lang} now={now} quiet className="lg:col-start-1" />
      </div>

      {summaryHref && (
        <p>
          <Link href={summaryHref} data-day-summary className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-sapphire underline">
            {t(lang, 'c688.summary.open')}
            <Icon name="arrow" className="h-4 w-4" aria-hidden="true" />
          </Link>
        </p>
      )}
    </div>
  );
}
