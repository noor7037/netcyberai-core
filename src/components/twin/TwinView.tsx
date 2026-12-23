'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import type { MessageKey } from '@/lib/i18n';
import { TWIN_KINDS, type TwinKind, type TwinResult } from '@/lib/twin/rules';
import { AiToolShell } from '@/components/ai-tools/AiToolShell';
import { QuestionCard, type TwinOptions } from './QuestionCard';
import { ResultCard } from './ResultCard';

// Digital Twin v1 (C571), for the principal and the school admin. Three plain questions, each with its form; the
// answer appears under them as a range with its basis, every assumption, the dates it rests on and what it does not
// cover; and the earlier questions are kept below, each openable. Nothing is worked out here: every figure is the
// server's, and every word is in the message files.

export type TwinRun = { runId: string; kind: TwinKind; inputs: Record<string, unknown>; result: TwinResult; createdAt: string };
export type TwinData = { runs: TwinRun[]; options: TwinOptions };

const dayWords = (lang: string, iso: string) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export function TwinView() {
  const { t, lang } = useT();
  const [data, setData] = useState<TwinData | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<TwinKind | null>(null);
  const [latest, setLatest] = useState<TwinRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/twin/runs').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as TwinData | null) : null;
    setFailed(!got);
    if (got) setData(got);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const ask = async (kind: TwinKind, body: Record<string, unknown>) => {
    setBusy(kind);
    setError(null);
    const res = await fetch('/api/app/twin/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as { run: TwinRun } | null) : null;
    setBusy(null);
    if (!got) return setError(t(res?.status === 400 ? 'twin.err.input' : 'twin.err.failed'));
    setLatest(got.run);
    setData((d) => (d ? { ...d, runs: [got.run, ...d.runs.filter((r) => r.runId !== got.run.runId)].slice(0, 20) } : d));
  };

  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('twin.err.load')}</p>;
  if (!data) return null;
  const earlier = data.runs.filter((r) => r.runId !== latest?.runId);
  return (
    <div lang={lang} data-twin={data.runs.length === 0 ? 'empty' : 'ready'} className="flex flex-col gap-4 text-sm text-slate">
      {error && <p role="alert" data-twin-error className="rounded-md border border-red-800/30 px-3 py-2 font-semibold text-red-800">{error}</p>}
      <AiToolShell
        id="twin"
        line={t('c578i.line.twin')}
        label={t('c578i.tabs.twin')}
        stats={[
          { id: 'asked', label: t('c578i.twin.asked'), value: data.runs.length, tab: 'past' },
          ...(data.runs[0] ? [{ id: 'last', label: t('c578i.twin.last'), value: dayWords(lang, data.runs[0].createdAt), tab: 'past' }] : []),
        ]}
        tabs={[
          { id: 'ask', label: t('c578i.twin.askTab'), content: (
            <>
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {TWIN_KINDS.map((kind) => (
          <QuestionCard key={kind} kind={kind} options={data.options} busy={busy === kind} onAsk={(body) => void ask(kind, body)} />
        ))}
      </div>

      {latest && <ResultCard result={latest.result} />}
      {data.runs.length === 0 && !latest && (
        <div data-empty="twin" className="flex flex-col gap-1 rounded-xl border border-dashed border-slate/20 bg-white p-5">
          <p className="text-base font-bold text-slate">{t('twin.empty.title')}</p>
          <p className="max-w-prose">{t('twin.empty.text')}</p>
        </div>
      )}
            </>
          ) },
          { id: 'past', label: t('twin.past.title'), count: earlier.length, content: earlier.length > 0 ? (
          <section data-twin-history className="flex flex-col gap-2">
            <h2 className="text-base font-extrabold text-slate">{t('twin.past.title')}</h2>
            <ul className="flex flex-col gap-2">
              {earlier.map((r) => (
                <li key={r.runId} className="flex min-w-0 flex-col gap-2 rounded-xl border border-slate/10 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 font-semibold">
                      {t(`twin.q.${r.kind}.title` as MessageKey)} <span className="font-normal text-slate/70">· {dayWords(lang, r.createdAt)}</span>
                    </p>
                    <button type="button" aria-expanded={open === r.runId} onClick={() => setOpen(open === r.runId ? null : r.runId)} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
                      {open === r.runId ? t('twin.past.hide') : t('twin.past.show')}
                    </button>
                  </div>
                  {open === r.runId && <ResultCard result={r.result} heading={t(`twin.q.${r.kind}.title` as MessageKey)} />}
                </li>
              ))}
            </ul>
          </section>
          ) : <p className="rounded-md bg-off-white px-3 py-2">{t('c578i.twin.noPast')}</p> },
          { id: 'how', label: t('c578i.tab.how'), content: <p className="max-w-prose">{t('twin.intro')}</p> },
        ]}
      />
    </div>
  );
}
