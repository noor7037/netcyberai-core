'use client';

import { useT } from '@/components/app-shell/LangContext';
import { Badge } from '@/components/ui/Badge';
import type { RunView } from '@/lib/automation/store';
import type { MessageKey } from '@/lib/i18n';

// The record of every run (C570): when, which rule, the result and what it found and made. One row a run, newest first. A
// failed run says so; it never names a child.
const COUNTS = ['found', 'cardsOpened', 'cardsClosed', 'draftsWritten', 'draftsSkipped', 'noClassTeacher'] as const;

export function RunsTab({ runs }: { runs: RunView[] }) {
  const { t, lang } = useT();
  const stamp = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  if (runs.length === 0) return <p data-automation="empty" className="rounded-xl border border-dashed border-slate/20 bg-white p-4 text-sm text-slate">{t('auto.runs.empty')}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {runs.map((r) => (
        <li key={r.runId} data-automation-run={r.runId} data-outcome={r.outcome} className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 break-words text-sm font-bold text-slate">
              {t('auto.runs.when')}: {stamp.format(new Date(r.startedAt))}
            </p>
            <Badge variant={r.outcome === 'done' ? 'success' : r.outcome === 'failed' ? 'danger' : 'neutral'}>{t(`auto.runs.outcome.${r.outcome}` as MessageKey)}</Badge>
          </div>
          <p className="break-words text-sm text-slate">
            {t('auto.runs.rule')}: {t(`auto.rule.${r.ruleKey}.name` as MessageKey)}
          </p>
          {r.outcome !== 'failed' && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate/80">
              {COUNTS.filter((k) => (r.counts[k] ?? 0) > 0).map((k) => (
                <li key={k}>{t(`auto.runs.count.${k}` as MessageKey, { n: r.counts[k] })}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
