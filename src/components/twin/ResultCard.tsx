'use client';

import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';
import { isMessageKey, type Lang, type MessageKey } from '@/lib/i18n';
import type { Line, TwinResult } from '@/lib/twin/rules';

// One finished answer of the Digital Twin (C571): the range first, then what it is based on, every assumption, the
// dates of the records it rests on, and what it does not cover. Nothing is worked out here: every number is in the
// stored result, and every sentence is a message key with its numbers.

const BOX = 'flex min-w-0 flex-col gap-3 rounded-xl border border-slate/10 bg-white p-4';

const dayWords = (lang: Lang, iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const rupees = (minor: number) => `₹${Math.round(minor / 100).toLocaleString('en-IN')}`;

export function lineText(t: (key: MessageKey, params?: Record<string, string | number>) => string, line: Line): string {
  return isMessageKey(line.key) ? t(line.key, line.params) : line.key;
}

export function ResultCard({ result, heading }: { result: TwinResult; heading?: string }) {
  const { t, lang } = useT();
  const num = (n: number | string | null | undefined) => (typeof n === 'number' ? n.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN') : String(n ?? ''));
  const detail = result.detail;
  const money = result.unit === 'minor';
  const rangeKey = `twin.res.range.${result.kind}` as MessageKey;
  const cover = `twin.cover.${result.kind}` as MessageKey;
  return (
    <article data-twin-result={result.kind} data-twin-state={result.notEnoughData ? 'no-data' : 'range'} lang={lang} className={BOX}>
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-extrabold text-slate">{heading ?? t('twin.res.title')}</h3>
        {result.yourAssumption && <Badge variant="warning">{t('twin.res.yours')}</Badge>}
      </header>

      {result.notEnoughData || result.low === null || result.high === null ? (
        <div data-twin-no-data className="flex flex-col gap-1 rounded-md bg-off-white px-3 py-2">
          <p className="font-bold text-slate">{t('twin.res.noData')}</p>
          <p>{result.notEnoughData ? lineText(t, result.notEnoughData) : null}</p>
          <p className="text-slate/70">{t('twin.res.noFigure')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <p data-twin-range className="text-xl font-extrabold text-slate">
            {t(rangeKey, { low: money ? rupees(result.low) : num(result.low), high: money ? rupees(result.high) : num(result.high) })}
          </p>
          {result.kind === 'fee_change' && (
            <p>{t('twin.res.fee.leave', { low: num(detail.leaversLow), high: num(detail.leaversHigh), roll: num(detail.currentRoll) })}</p>
          )}
          {result.kind === 'hiring' && <p>{t('twin.res.hire.now', { low: num(detail.nowLow), high: num(detail.nowHigh), avg: num(detail.nowAverage) })}</p>}
          {result.kind === 'attendance_target' && (
            <>
              <p>{t('twin.res.att.now', { low: num(detail.rateLowPercent), high: num(detail.rateHighPercent), target: num(detail.targetPercent) })}</p>
              {result.low === 0 && <p>{t('twin.res.att.met')}</p>}
            </>
          )}
        </div>
      )}

      <section>
        <h4 className="font-bold text-slate">{t('twin.res.basis')}</h4>
        <p data-twin-basis>{lineText(t, result.basis)}</p>
      </section>
      <section>
        <h4 className="font-bold text-slate">{t('twin.res.assumptions')}</h4>
        <ul data-twin-assumptions className="mt-1 list-disc space-y-1 pl-5">
          {result.assumptions.map((a, i) => (
            <li key={`${a.key}-${i}`}>{lineText(t, a)}</li>
          ))}
        </ul>
      </section>
      <p data-twin-window className="text-slate/70">{t('twin.res.window', { from: dayWords(lang, result.window.from), to: dayWords(lang, result.window.to) })}</p>
      <section className="rounded-md bg-off-white px-3 py-2">
        <h4 className="font-bold text-slate">{t('twin.res.cover')}</h4>
        <p data-twin-cover>{t(cover)}</p>
      </section>
    </article>
  );
}
