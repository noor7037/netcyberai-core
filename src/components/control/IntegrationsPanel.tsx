'use client';

import { serviceName } from './code-words';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { ConsoleTabs, Panel, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { Fold } from '@/components/control/console/Fold';
import { notSetUp } from '@/components/control/console/folds';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { MessageKey } from '@/lib/i18n';

// Control → Integrations (W21-M6): every outside service in one table, its state, its key as the last four
// characters, its last test, and where it is set. "Test" runs the existing test where one exists.

type Row = { id: string; kind: string; name: string; state: string; keyLast4: string | null; testedAt: string | null; testOk: boolean | null; where: string | null; test: { url: string; body: Record<string, string> } | null };
const TAP = 'inline-flex min-h-[44px] items-center rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';

const STATE_TONE: Record<string, Tone> = { on: 'ok', saved: 'off', off: 'off', not_set: 'watch', failed: 'fault', not_started: 'off' };

// `tab`: every service, or only those that ask for the founder (a failed test, a test never run, a key not set).
export function IntegrationsPanel({ tab }: { tab: 'all' | 'attention' }) {
  const { t, lang, has } = useWords();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; name: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/control/integrations').catch(() => null);
    const out = res?.ok ? ((await res.json().catch(() => null)) as { integrations: Row[] } | null) : null;
    setRows(out?.integrations ?? null);
    setFailed(!out);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const runTest = async (r: Row) => {
    if (!r.test) return;
    setTesting(r.id);
    setNote(null);
    const res = await fetch(r.test.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r.test.body) }).catch(() => null);
    const out = (await res?.json().catch(() => null)) as { ok?: boolean; works?: boolean } | null;
    setTesting(null);
    setNote({ ok: Boolean(res?.ok && (out?.works ?? out?.ok)), name: r.name });
    void load();
  };

  const word = (prefix: string, v: string) => {
    const k = `${prefix}${v}`;
    return has(k) ? t(k as MessageKey) : v;
  };
  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const columns: TableColumn<Row>[] = [
    {
      key: 'name',
      header: t('control.m6.int.col.name'),
      render: (r) => (
        <span className="flex flex-col gap-0.5">
          <span className="font-medium text-slate">{serviceName(r.name)}</span>
          <span className="text-xs font-normal text-slate/70">{word('control.m6.int.kind.', r.kind)}</span>
        </span>
      ),
    },
    { key: 'state', header: t('control.m6.int.col.state'), render: (r) => <StatusChip tone={STATE_TONE[r.state] ?? 'off'}>{word('control.m6.int.state.', r.state)}</StatusChip> },
    {
      key: 'tested',
      header: t('control.m6.int.col.tested'),
      render: (r) => (
        <span className="flex flex-wrap items-center justify-end gap-1 md:justify-start">
          {r.testedAt ? (
            <>
              <StatusChip tone={r.testOk ? 'ok' : 'fault'}>{t(r.testOk ? 'control.m6.int.passed' : 'control.m6.int.failed')}</StatusChip>
              <time dateTime={r.testedAt}>{when.format(new Date(r.testedAt))}</time>
            </>
          ) : (
            <span>{r.test ? t('control.m6.never') : t('control.m6.int.noTest')}</span>
          )}
          {r.keyLast4 && <code className="text-xs">{t('control.m6.int.last4', { last4: r.keyLast4 })}</code>}
        </span>
      ),
    },
    {
      key: 'act',
      header: t('control.m6.int.col.action'),
      render: (r) => (
        <span className="flex flex-wrap gap-2">
          {r.test && (
            <button type="button" className={TAP} disabled={testing !== null} onClick={() => void runTest(r)} aria-label={t('control.m6.int.testFor', { name: r.name })}>
              {testing === r.id ? t('control.m6.int.testing') : t('control.m6.int.test')}
            </button>
          )}
          {r.where ? (
            <Link href={r.where} className={TAP}>
              {t('control.m6.int.open')}
            </Link>
          ) : (
            <span className="text-sm text-slate">{t(r.state === 'not_started' ? 'control.m6.int.later' : 'control.m6.int.onServer')}</span>
          )}
        </span>
      ),
    },
  ];

  const all = rows ?? [];
  const failedTest = (r: Row) => r.state === 'failed' || (r.testedAt !== null && r.testOk === false);
  const neverTested = (r: Row) => r.test !== null && r.testedAt === null;
  const notSet = (r: Row) => r.state === 'not_set';
  const needs = all.filter((r) => failedTest(r) || neverTested(r) || notSet(r));
  const shown = tab === 'attention' ? needs : all;
  const stats: Stat[] = rows
    ? [
        { id: 'services', label: t('control.m6.int.stat.services'), value: String(all.length), note: t('control.m6.int.stat.services.note'), tone: 'info', href: '/control/integrations' },
        { id: 'on', label: t('control.m6.int.stat.on'), value: String(all.filter((r) => r.state === 'on').length), note: t('control.m6.int.stat.on.note'), tone: 'ok', href: '/control/integrations' },
        { id: 'failed', label: t('control.m6.int.stat.failed'), value: String(all.filter(failedTest).length), note: t('control.m6.int.stat.failed.note'), tone: all.some(failedTest) ? 'fault' : 'ok', href: '/control/integrations?tab=attention' },
        { id: 'untested', label: t('control.m6.int.stat.untested'), value: String(all.filter(neverTested).length), note: t('control.m6.int.stat.untested.note'), tone: all.some(neverTested) ? 'watch' : 'ok', href: '/control/integrations?tab=attention' },
        { id: 'notSet', label: t('control.m6.int.stat.notSet'), value: String(all.filter(notSet).length), note: t('control.m6.int.stat.notSet.note'), tone: all.some(notSet) ? 'watch' : 'ok', href: '/control/integrations?tab=attention' },
      ]
    : [];
  const tabs = [
    { id: 'all', label: t('control.m6.int.tab.all') },
    { id: 'attention', label: t('control.m6.int.tab.attention'), count: needs.length, tone: 'watch' as const },
  ];

  const ready = shown.filter((r) => !notSetUp(r));
  const unset = shown.filter(notSetUp);
  const list = (part: Row[]) => (
          <Table
            columns={columns}
            rows={part}
            getRowId={(r) => r.id}
            state={rows === null && !failed ? 'loading' : failed ? 'error' : 'ready'}
            errorMessage={t('control.m6.loadError')}
            retryAction={
              <button type="button" className={TAP} onClick={() => void load()}>
                {t('control.m6.retry')}
              </button>
            }
            emptyTitle={t(tab === 'attention' ? 'control.m6.int.nothingToDo' : 'control.m6.int.empty')}
          />
  );

  return (
    <section lang={lang} data-integrations className="flex flex-col gap-4">
      {rows && <StatStrip stats={stats} label={t('control.m6.int.stat.aria')} />}
      <ConsoleTabs tabs={tabs} active={tab} base="/control/integrations" label={t('control.m6.int.tabs.aria')} />
      {note && (
        <p role={note.ok ? 'status' : 'alert'} className={`rounded-md border-2 bg-white px-4 py-3 text-sm font-bold ${note.ok ? 'border-emerald-text text-emerald-text' : 'border-red-600 text-red-800'}`}>
          {t(note.ok ? 'control.m6.int.testOk' : 'control.m6.int.testBad', { name: note.name })}
        </p>
      )}
      <Panel id="int-list" title={t(tab === 'attention' ? 'control.m6.int.tab.attention' : 'control.m6.int.title')} meta={t('control.m6.int.stat.services.note')} flush>
        {/* “Needs a look” is itself the short list, so nothing in it is closed. */}
        {tab === 'attention' || rows === null || failed || shown.length === 0 ? (
          list(shown)
        ) : (
          // What is set up first; what has no key waits closed, with its number showing (C692).
          <div className="flex flex-col gap-3 p-3">
            {ready.length > 0 && list(ready)}
            {unset.length > 0 && (
              <Fold data-int-unset="" title={t('c692.int.unset', { n: unset.length })}>
                {list(unset)}
              </Fold>
            )}
          </div>
        )}
      </Panel>
    </section>
  );
}
