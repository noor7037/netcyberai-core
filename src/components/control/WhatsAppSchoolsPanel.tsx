'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Panel, StatStrip, StatusChip, type Stat, type Tone } from '@/components/control/console/Console';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { MessageKey } from '@/lib/i18n';
import { WhatsAppTabs } from './WhatsAppAccountPanel';

// Control → WhatsApp, per school (W21-M6): each school's number and status, today's sends and failures from the
// delivery log, and the held queue with "Release" where the gate allows. No parent's number, name or words.

type School = { schoolId: string; schoolName: string; isFixture: boolean; pilotNoOutbound: boolean; number: string | null; status: string; sentToday: number; failedToday: number; stoppedToday: number; queued: number };
type Held = { logId: string; schoolId: string; schoolName: string; template: string; purpose: string | null; createdAt: string; notBefore: string | null; attempts: number; releasable: boolean; heldBy: 'quiet_hours' | 'mark_check' | 'pilot' | 'sending' | null };
const TAP = 'inline-flex min-h-[44px] items-center rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

const STATUS_TONE: Record<string, Tone> = { active: 'ok', platform_default: 'info', not_configured: 'off', pending_verification: 'watch', suspended: 'fault', revoked: 'fault' };

// `section`: each school's number and today's sends (Schools tab), or the queue of held messages (Held tab).
export function WhatsAppSchoolsPanel({ section }: { section: 'schools' | 'held' }) {
  const { t, lang, has } = useWords();
  const [data, setData] = useState<{ schools: School[]; held: Held[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [releasing, setReleasing] = useState<Held | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/control/whatsapp/schools').catch(() => null);
    const out = res?.ok ? ((await res.json().catch(() => null)) as { schools: School[]; held: Held[] } | null) : null;
    setData(out);
    setFailed(!out);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const release = async () => {
    if (!releasing) return;
    setBusy(true);
    setError(null);
    const res = await fetch('/api/control/whatsapp/schools', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'release', logId: releasing.logId, reason }) }).catch(() => null);
    const out = (await res?.json().catch(() => null)) as { code?: string } | null;
    setBusy(false);
    if (!res?.ok) {
      const k = `control.m6.wa.refused.${out?.code ?? ''}`;
      return setError(out?.code === 'reason_required' ? t('control.m6.reasonNeeded') : has(k) ? t(k as MessageKey) : t('control.m6.notSaved'));
    }
    setReleasing(null);
    setDone(true);
    void load();
  };

  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const statusWord = (s: string) => {
    const k = `control.m6.wa.status.${s}`;
    return has(k) ? t(k as MessageKey) : s;
  };
  const schoolCols: TableColumn<School>[] = [
    { key: 'school', header: t('control.m6.col.school'), render: (r) => <Link href={`/control/schools/${r.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">{r.schoolName}{r.isFixture ? ` · ${t('control.m6.testSchool')}` : ''}</Link> },
    { key: 'number', header: t('control.m6.wa.col.number'), render: (r) => r.number ?? t('control.m6.wa.platformNumber') },
    { key: 'status', header: t('control.m6.wa.col.status'), render: (r) => <span className="flex flex-wrap items-center gap-1"><StatusChip tone={STATUS_TONE[r.status] ?? 'off'}>{statusWord(r.status)}</StatusChip>{r.pilotNoOutbound && <StatusChip tone="watch">{t('control.m6.wa.pilot')}</StatusChip>}</span> },
    { key: 'sent', header: t('control.m6.wa.col.sent'), render: (r) => r.sentToday },
    { key: 'failed', header: t('control.m6.wa.col.failed'), render: (r) => r.failedToday },
    { key: 'stopped', header: t('control.m6.wa.col.stopped'), render: (r) => r.stoppedToday },
    { key: 'queued', header: t('control.m6.wa.col.queued'), render: (r) => r.queued },
  ];
  const heldCols: TableColumn<Held>[] = [
    { key: 'school', header: t('control.m6.col.school'), render: (r) => <Link href={`/control/schools/${r.schoolId}`} className="inline-flex min-h-[44px] items-center text-royal underline">{r.schoolName}</Link> },
    { key: 'template', header: t('control.m6.wa.col.template'), render: (r) => <span className="break-all font-mono text-xs">{r.template}</span> },
    { key: 'made', header: t('control.m6.wa.col.made'), render: (r) => <time dateTime={r.createdAt}>{when.format(new Date(r.createdAt))}</time> },
    { key: 'goes', header: t('control.m6.wa.col.goes'), render: (r) => (r.notBefore ? <time dateTime={r.notBefore}>{when.format(new Date(r.notBefore))}</time> : '') },
    {
      key: 'act',
      header: t('control.m6.wa.col.action'),
      render: (r) =>
        r.releasable ? (
          <button type="button" className={TAP} onClick={() => { setReleasing(r); setReason(''); setError(null); }} aria-label={t('control.m6.wa.releaseFor', { school: r.schoolName })}>
            {t('control.m6.wa.release')}
          </button>
        ) : (
          <span className="text-sm text-slate">{t(`control.m6.wa.heldBy.${r.heldBy ?? 'sending'}` as MessageKey)}</span>
        ),
    },
  ];

  const tableState = data === null && !failed ? 'loading' : failed ? 'error' : 'ready';
  const schools = data?.schools ?? [];
  const sum = (f: (r: School) => number) => schools.reduce((n, r) => n + f(r), 0);
  const failedToday = sum((r) => r.failedToday);
  const held = data?.held ?? [];
  const waitingOnUs = held.filter((h) => h.releasable).length;
  const stats: Stat[] = data
    ? [
        { id: 'sent', label: t('wa.c576.stat.sent'), value: String(sum((r) => r.sentToday)), note: t('wa.c576.stat.today'), tone: 'ok', href: '/control/whatsapp?tab=schools' },
        { id: 'failed', label: t('wa.c576.stat.failed'), value: String(failedToday), note: t('wa.c576.stat.failed.note'), tone: failedToday > 0 ? 'fault' : 'ok', href: '/control/monitoring?tab=messages' },
        { id: 'stopped', label: t('wa.c576.stat.stopped'), value: String(sum((r) => r.stoppedToday)), note: t('wa.c576.stat.stopped.note'), tone: 'info', href: '/control/whatsapp?tab=schools' },
        { id: 'held', label: t('wa.c576.stat.held'), value: String(held.length), note: t('wa.c576.stat.held.note', { n: waitingOnUs }), tone: waitingOnUs > 0 ? 'watch' : 'ok', href: '/control/whatsapp?tab=held' },
        { id: 'own', label: t('wa.c576.stat.own'), value: String(schools.filter((r) => r.number !== null).length), note: t('wa.c576.stat.own.note', { n: schools.length }), tone: 'info', href: '/control/whatsapp?tab=schools' },
      ]
    : [];
  return (
    <section lang={lang} data-wa-schools className="flex flex-col gap-4">
      {data && <StatStrip stats={stats} label={t('wa.c576.stat.aria.schools')} />}
      <WhatsAppTabs active={section} label={(k) => t(k)} />
      {section === 'schools' && (
        <Panel id="wa-schools" title={t('control.m6.wa.title')} meta={t('control.m6.wa.about')} flush>
          <Table
            columns={schoolCols}
            rows={data?.schools ?? []}
            getRowId={(r) => r.schoolId}
            state={tableState}
            errorMessage={t('control.m6.loadError')}
            retryAction={
              <button type="button" className={TAP} onClick={() => void load()}>
                {t('control.m6.retry')}
              </button>
            }
            emptyTitle={t('control.m6.noSchools')}
          />
        </Panel>
      )}
      {section === 'held' && (
        <Panel id="wa-held" title={t('control.m6.wa.heldTitle')} meta={t('control.m6.wa.heldAbout')} flush>
          {done && (
            <p role="status" className="m-4 rounded-md border-2 border-emerald-text bg-white px-4 py-3 text-sm font-bold text-emerald-text">
              {t('control.m6.wa.released')}
            </p>
          )}
          <Table columns={heldCols} rows={data?.held ?? []} getRowId={(r) => r.logId} state={tableState} errorMessage={t('control.m6.loadError')} emptyTitle={t('control.m6.wa.heldEmpty')} />
        </Panel>
      )}
      <Modal open={releasing !== null} onClose={() => setReleasing(null)} title={releasing ? t('control.m6.wa.releaseFor', { school: releasing.schoolName }) : ''}>
        {releasing && (
          <form
            data-wa-release-form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void release();
            }}
          >
            <p className="text-sm text-slate">{t('control.m6.wa.releaseHelp')}</p>
            <Input id="release-reason" data-autofocus label={t('control.m6.reason')} helperText={t('control.m6.reasonHelp')} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
            {error && (
              <p role="alert" className="text-sm font-semibold text-red-800">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={PRIMARY} disabled={busy}>
                {t('control.m6.wa.release')}
              </button>
              <button type="button" className={TAP} onClick={() => setReleasing(null)}>
                {t('control.m6.cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
