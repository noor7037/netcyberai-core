import { AppCard } from '@/components/app-ui/Card';
import { EmptyState } from '@/components/app-ui/States';
import { formatValue } from '@/components/app-ui/format';
import { t, type Lang, type MessageKey } from '@/lib/i18n';
import type { FactRange } from '@/lib/insights/types';
import { growthChange, type Growth, type GrowthLine } from '@/lib/reports/growth';

// Growth so far (C664; src/lib/reports/growth.ts). The numbers, side by side, and the change in words: more, fewer or
// the same. No colour says good or bad, because a change alone does not say why.

const dayWords = (iso: string, lang: Lang) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const span = (r: FactRange, lang: Lang) => t(lang, 'grow.span', { from: dayWords(r.from, lang), to: dayWords(r.to, lang) });

function changeWords(line: Pick<GrowthLine, 'unit' | 'first' | 'latest'>, lang: Lang): string {
  const by = growthChange(line);
  if (by === null) return t(lang, 'grow.change.none');
  if (by === 0) return t(lang, 'grow.change.same');
  const amount = formatValue(Math.abs(by), line.unit === 'percent' ? 'score' : 'count');
  return t(lang, `grow.change.${by > 0 ? 'up' : 'down'}${line.unit === 'percent' ? 'Points' : ''}` as MessageKey, { by: amount });
}

function Row({ name, line, lang, compared }: { name: string; line: Pick<GrowthLine, 'unit' | 'first' | 'latest'>; lang: Lang; compared: boolean }) {
  const cell = 'text-lg font-bold tabular-nums text-slate';
  return (
    <li data-growth-line className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-slate/10 py-3 first:border-t-0 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_minmax(0,1.4fr)] sm:items-center">
      <span className="col-span-2 text-sm font-semibold text-slate sm:col-span-1">{name}</span>
      <span className="flex flex-col">
        <span className="text-xs text-slate/70">{t(lang, 'grow.first')}</span>
        <span className={cell}>{formatValue(line.first, line.unit)}</span>
      </span>
      {compared && (
        <>
          <span className="flex flex-col">
            <span className="text-xs text-slate/70">{t(lang, 'grow.latest')}</span>
            <span className={cell}>{formatValue(line.latest, line.unit)}</span>
          </span>
          <span className="col-span-2 text-sm text-slate/80 sm:col-span-1">{changeWords(line, lang)}</span>
        </>
      )}
    </li>
  );
}

export function GrowthView({ growth, lang }: { growth: Growth | null; lang: Lang }) {
  if (!growth) return <EmptyState title={t(lang, 'grow.failed.title')} whatToDo={t(lang, 'grow.failed.do')} />;
  if (growth.state === 'not_started') return <EmptyState title={t(lang, 'grow.empty.title')} whatToDo={t(lang, 'grow.empty.do')} />;
  const { spans, lines, learning, examsOn } = growth;
  const compared = spans.latest !== null;
  return (
    <div className="flex max-w-4xl flex-col gap-4" data-growth>
      <AppCard
        title={t(lang, 'grow.daily.title')}
        description={compared && spans.latest ? t(lang, 'grow.daily.both', { first: span(spans.first, lang), latest: span(spans.latest, lang) }) : t(lang, 'grow.daily.wait', { first: span(spans.first, lang), date: dayWords(spans.comparableFrom, lang) })}
      >
        <ul className="flex flex-col">
          {lines.map((line) => (
            <Row key={line.id} name={t(lang, `grow.line.${line.id}` as MessageKey)} line={line} lang={lang} compared={compared} />
          ))}
        </ul>
      </AppCard>
      {examsOn && (
        <AppCard title={t(lang, 'grow.learning.title')} description={learning ? t(lang, 'grow.learning.about', { children: learning.children, results: learning.results }) : t(lang, 'grow.learning.wait')}>
          {learning && (
            <ul>
              <li className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 sm:items-center" data-growth-learning>
                <span className="flex flex-col">
                  <span className="text-xs text-slate/70">{t(lang, 'grow.learning.first')}</span>
                  <span className="text-lg font-bold tabular-nums text-slate">{formatValue(learning.first, 'percent')}</span>
                </span>
                <span className="flex flex-col">
                  <span className="text-xs text-slate/70">{t(lang, 'grow.learning.latest')}</span>
                  <span className="text-lg font-bold tabular-nums text-slate">{formatValue(learning.latest, 'percent')}</span>
                </span>
                <span className="col-span-2 text-sm text-slate/80 sm:col-span-1">{changeWords({ unit: 'percent', first: learning.first, latest: learning.latest }, lang)}</span>
              </li>
            </ul>
          )}
        </AppCard>
      )}
      <p className="text-sm text-slate/80">{t(lang, 'grow.honest')}</p>
    </div>
  );
}
