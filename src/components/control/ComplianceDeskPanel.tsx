'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { ConsoleTabs, Panel, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { Modal } from '@/components/ui/Modal';
import { Table, type TableColumn } from '@/components/ui/Table';
import { Textarea } from '@/components/ui/Textarea';
import type { MessageKey } from '@/lib/i18n';

// Control → Compliance (W21-M6): the data-request desk across schools, the consent ledger's counts and the
// retention jobs' last runs. Ids, types, states, counts and times only. "Mark done" closes an access or correction
// request with a note; a deletion request closes only through its authorised erasure in the school app.

type Req = { requestId: string; schoolId: string; schoolName: string; type: string; status: string; createdAt: string; daysOpen: number; authorized: boolean; closable: boolean };
type Consent = { purpose: string; granted: number; withdrawn: number };
type Run = { type: string; lastSucceededAt: string | null; lastStatus: string | null; lastRunAt: string | null; dead: number };
type Desk = { requests: Req[]; consent: Consent[]; retention: Run[] };
const TAP = 'inline-flex min-h-[44px] items-center rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

const STATUS_TONE: Record<string, Tone> = { logged: 'watch', in_progress: 'watch', completed: 'ok', rejected: 'off' };

// `tab`: the data requests, the consent counts or the deletion jobs; the page picks one with ?tab=.
export function ComplianceDeskPanel({ tab }: { tab: 'requests' | 'consent' | 'retention' }) {
  const { t, lang, has } = useWords();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [failed, setFailed] = useState(false);
  const [closing, setClosing] = useState<Req | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/control/compliance').catch(() => null);
    const out = res?.ok ? ((await res.json().catch(() => null)) as Desk | null) : null;
    setDesk(out);
    setFailed(!out);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const word = (prefix: string, v: string) => {
    const k = `${prefix}${v}`;
    return has(k) ? t(k as MessageKey) : v;
  };
  const markDone = async () => {
    if (!closing) return;
    setBusy(true);
    setError(null);
    const res = await fetch('/api/control/compliance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'done', requestId: closing.requestId, note }) }).catch(() => null);
    const out = (await res?.json().catch(() => null)) as { code?: string } | null;
    setBusy(false);
    if (!res?.ok) return setError(out?.code === 'note_required' ? t('control.m6.cmp.noteNeeded') : t('control.m6.notSaved'));
    setClosing(null);
    setDone(true);
    void load();
  };

  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const at = (v: string | null) => (v ? <time dateTime={v}>{when.format(new Date(v))}</time> : t('control.m6.never'));
  const state = desk === null && !failed ? 'loading' : failed ? 'error' : 'ready';
  const reqCols: TableColumn<Req>[] = [
    { key: 'school', header: t('control.m6.col.school'), render: (r) => <Link href={`/control/schools/${r.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">{r.schoolName}</Link> },
    { key: 'type', header: t('control.m6.cmp.col.type'), render: (r) => word('control.m6.cmp.type.', r.type) },
    { key: 'status', header: t('control.m6.cmp.col.status'), render: (r) => <StatusChip tone={STATUS_TONE[r.status] ?? 'off'}>{word('control.m6.cmp.status.', r.status)}</StatusChip> },
    { key: 'made', header: t('control.m6.cmp.col.logged'), render: (r) => at(r.createdAt) },
    { key: 'days', header: t('control.m6.cmp.col.days'), render: (r) => t('control.m6.cmp.days', { n: r.daysOpen }) },
    {
      key: 'act',
      header: t('control.m6.cmp.col.action'),
      render: (r) =>
        r.closable ? (
          <button type="button" className={TAP} onClick={() => { setClosing(r); setNote(''); setError(null); }} aria-label={t('control.m6.cmp.doneFor', { school: r.schoolName })}>
            {t('control.m6.cmp.done')}
          </button>
        ) : r.type === 'deletion' && (r.status === 'logged' || r.status === 'in_progress') ? (
          <span className="text-sm text-slate">{t('control.m6.cmp.deletionInSchool')}</span>
        ) : null,
    },
  ];
  const consentCols: TableColumn<Consent>[] = [
    { key: 'purpose', header: t('control.m6.cmp.col.purpose'), render: (r) => <span className="font-mono text-xs">{r.purpose}</span> },
    { key: 'granted', header: t('control.m6.cmp.col.granted'), render: (r) => r.granted },
    { key: 'withdrawn', header: t('control.m6.cmp.col.withdrawn'), render: (r) => r.withdrawn },
  ];
  const runCols: TableColumn<Run>[] = [
    { key: 'type', header: t('control.m6.cmp.col.job'), render: (r) => word('control.m6.cmp.job.', r.type.replace('.', '_')) },
    { key: 'ok', header: t('control.m6.cmp.col.lastOk'), render: (r) => at(r.lastSucceededAt) },
    { key: 'last', header: t('control.m6.cmp.col.lastRun'), render: (r) => (r.lastStatus ? <span>{word('control.m6.cmp.run.', r.lastStatus)} · {at(r.lastRunAt)}</span> : t('control.m6.never')) },
    { key: 'dead', header: t('control.m6.cmp.col.dead'), render: (r) => (r.dead > 0 ? <StatusChip tone="fault">{r.dead}</StatusChip> : r.dead) },
  ];

  const requests = desk?.requests ?? [];
  const open = requests.filter((r) => r.status === 'logged' || r.status === 'in_progress');
  const openDeletions = open.filter((r) => r.type === 'deletion');
  const oldest = open.reduce((n, r) => Math.max(n, r.daysOpen), 0);
  const granted = (desk?.consent ?? []).reduce((n, c) => n + c.granted, 0);
  const withdrawn = (desk?.consent ?? []).reduce((n, c) => n + c.withdrawn, 0);
  const dead = (desk?.retention ?? []).reduce((n, r) => n + r.dead, 0);
  const stats: Stat[] = desk
    ? [
        { id: 'open', label: t('control.m6.cmp.stat.open'), value: String(open.length), note: t('control.m6.cmp.stat.open.note'), tone: open.length > 0 ? 'watch' : 'ok', href: '/control/compliance' },
        { id: 'deletions', label: t('control.m6.cmp.stat.deletions'), value: String(openDeletions.length), note: t('control.m6.cmp.stat.deletions.note'), tone: openDeletions.length > 0 ? 'watch' : 'ok', href: '/control/compliance' },
        { id: 'oldest', label: t('control.m6.cmp.stat.oldest'), value: open.length > 0 ? t('control.m6.cmp.days', { n: oldest }) : '–', note: t('control.m6.cmp.stat.oldest.note'), tone: open.length > 0 ? 'watch' : 'off', href: '/control/compliance' },
        { id: 'granted', label: t('control.m6.cmp.stat.granted'), value: String(granted), note: t('control.m6.cmp.stat.granted.note'), tone: 'ok', href: '/control/compliance?tab=consent' },
        { id: 'withdrawn', label: t('control.m6.cmp.stat.withdrawn'), value: String(withdrawn), note: t('control.m6.cmp.stat.withdrawn.note'), tone: 'info', href: '/control/compliance?tab=consent' },
        { id: 'dead', label: t('control.m6.cmp.stat.dead'), value: String(dead), note: t('control.m6.cmp.stat.dead.note'), tone: dead > 0 ? 'fault' : 'ok', href: '/control/compliance?tab=retention' },
      ]
    : [];
  const tabs = [
    { id: 'requests', label: t('control.m6.cmp.tab.requests'), count: open.length, tone: 'watch' as const },
    { id: 'consent', label: t('control.m6.cmp.tab.consent') },
    { id: 'retention', label: t('control.m6.cmp.tab.retention'), count: dead, tone: 'fault' as const },
  ];

  return (
    <section lang={lang} data-compliance-desk className="flex flex-col gap-4">
      {desk && <StatStrip stats={stats} label={t('control.m6.cmp.stat.aria')} />}
      <ConsoleTabs tabs={tabs} active={tab} base="/control/compliance" label={t('control.m6.cmp.tabs.aria')} />
      {tab === 'requests' && (
        <Panel id="cmp-requests" title={t('control.m6.cmp.requests')} meta={t('control.m6.cmp.requestsAbout')} flush>
          {done && (
            <p role="status" className="m-4 rounded-md border-2 border-emerald-text bg-white px-4 py-3 text-sm font-bold text-emerald-text">
              {t('control.m6.cmp.closed')}
            </p>
          )}
          <Table
            columns={reqCols}
            rows={desk?.requests ?? []}
            getRowId={(r) => r.requestId}
            state={state}
            errorMessage={t('control.m6.loadError')}
            retryAction={
              <button type="button" className={TAP} onClick={() => void load()}>
                {t('control.m6.retry')}
              </button>
            }
            emptyTitle={t('control.m6.cmp.noRequests')}
          />
        </Panel>
      )}
      {tab === 'consent' && (
        <Panel id="cmp-consent" title={t('control.m6.cmp.consent')} meta={t('control.m6.cmp.consentAbout')} flush>
          <Table columns={consentCols} rows={desk?.consent ?? []} getRowId={(r) => r.purpose} state={state} errorMessage={t('control.m6.loadError')} emptyTitle={t('control.m6.cmp.noConsent')} />
        </Panel>
      )}
      {tab === 'retention' && (
        <Panel id="cmp-retention" title={t('control.m6.cmp.retention')} meta={t('control.m6.cmp.retentionAbout')} flush>
          <Table columns={runCols} rows={desk?.retention ?? []} getRowId={(r) => r.type} state={state} errorMessage={t('control.m6.loadError')} emptyTitle={t('control.m6.never')} />
        </Panel>
      )}
      <Modal open={closing !== null} onClose={() => setClosing(null)} title={closing ? t('control.m6.cmp.doneFor', { school: closing.schoolName }) : ''}>
        {closing && (
          <form
            data-dsr-done-form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void markDone();
            }}
          >
            <p className="text-sm text-slate">{t('control.m6.cmp.doneHelp')}</p>
            <Textarea id="dsr-note" data-autofocus label={t('control.m6.cmp.note')} helperText={t('control.m6.cmp.noteHelp')} rows={4} minLength={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            {error && (
              <p role="alert" className="text-sm font-semibold text-red-800">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={PRIMARY} disabled={busy}>
                {t('control.m6.cmp.done')}
              </button>
              <button type="button" className={TAP} onClick={() => setClosing(null)}>
                {t('control.m6.cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
