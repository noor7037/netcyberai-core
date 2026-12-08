'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { useShownRefresh } from '@/components/dashboards/useShownRefresh';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { MessageKey } from '@/lib/i18n';

// Notices to parents (docs/25 slice 7i, C191). Staff write one for a class (the office, for every class too); it
// waits for the principal; approving it is what sends it. Who received and read it is counted from the message log.
//
// `shownAbove` (C210): the page was opened from the dashboard's "Notices waiting for approval", and those notices
// are drawn above this list. After a change made here, that list is read again too.

type Notice = { notice_id: string; class_id: string | null; class_name: string | null; body: string; status: 'waiting' | 'sent' | 'rejected'; written_by_name: string | null; written_at: string; decided_by_name: string | null; reject_reason: string | null; on_its_way: number; delivered: number; read: number; held: number; in_app: number; by_email: number };
type Data = { notices: Notice[]; classes: { class_id: string; name: string }[]; mayDecide: boolean; mayWriteToAll: boolean; whatsappLive: boolean };
const MAX = 600;
const ERRORS = ['words', 'class', 'whole_school', 'already_decided', 'reason', 'nobody'];
const VARIANT = { waiting: 'warning', sent: 'success', rejected: 'neutral' } as const;
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-50';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

export function NoticesView({ shownAbove = false }: { shownAbove?: boolean }) {
  const { t, lang } = useT();
  const refreshShown = useShownRefresh(shownAbove);
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [classId, setClassId] = useState('');
  const [body, setBody] = useState('');
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [writing, setWriting] = useState(false);
  const [only, setOnly] = useState<'all' | Notice['status']>('all');

  const load = useCallback(async () => {
    const res = await fetch('/api/app/communication/notices').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Data | null) : null;
    setFailed(!got);
    if (got) setData(got);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const send = async (url: string, payload: unknown, done: (r: Record<string, number>) => string) => {
    setBusy(true);
    setNote(null);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, text: ERRORS.includes(got?.code) ? t(`ntc.err.${got.code}` as MessageKey) : t('ntc.err.other') });
    setNote({ ok: true, text: done(got ?? {}) });
    setBody('');
    setWriting(false);
    setRejecting(null);
    setReason('');
    await load();
    // The notices waiting, drawn above this list, are read again too: one just approved or rejected waits no more.
    refreshShown();
  };

  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ntc.failed')}</p>;
  if (!data) return null;
  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const target = classId || (data.mayWriteToAll ? 'all' : (data.classes[0]?.class_id ?? ''));

  return (
    <section lang={lang} data-notices className="flex flex-col gap-4 rounded-lg border border-slate/10 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-1">
          <h2 className="text-base font-bold text-slate">{t('ntc.title')}</h2>
          <InfoTip>{t(data.mayDecide ? 'ntc.how.principal' : 'ntc.how')}</InfoTip>
        </div>
        {(data.classes.length > 0 || data.mayWriteToAll) && (
          <button type="button" data-notice-create aria-expanded={writing} className={PRIMARY} onClick={() => setWriting(!writing)}>
            {t('c578f.ntc.create')}
          </button>
        )}
      </div>
      {data.classes.length === 0 && !data.mayWriteToAll ? (
        <p data-notices-no-class className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ntc.noClass')}</p>
      ) : (
        writing && (
          <div className="flex flex-col gap-2 rounded-md border border-slate/10 p-3 lg:max-w-2xl">
            <div className="sm:max-w-xs">
              <Select id="notice-class" label={t('ntc.for')} value={target} onChange={(e) => setClassId(e.target.value)}>
                {data.mayWriteToAll && <option value="all">{t('ntc.allClasses')}</option>}
                {data.classes.map((c) => (
                  <option key={c.class_id} value={c.class_id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <Textarea id="notice-body" label={t('ntc.words')} rows={3} maxLength={MAX} helperText={t('ntc.left', { count: MAX - body.length })} value={body} onChange={(e) => setBody(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button type="button" data-notice-write disabled={busy || !body.trim() || !target} className={PRIMARY} onClick={() => void send('/api/app/communication/notices', { classId: target === 'all' ? null : target, body }, () => t('ntc.written'))}>
                {t('ntc.write')}
              </button>
              <button type="button" className={TAP} onClick={() => setWriting(false)}>{t('c578f.ntc.cancel')}</button>
            </div>
          </div>
        )
      )}
      {note && <p role="status" data-notices-note className={`rounded-md px-3 py-2 text-sm font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>{note.text}</p>}
      {data.notices.length > 0 && (
        <div role="group" aria-label={t('c578f.ntc.filter')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(['all', 'waiting', 'sent', 'rejected'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={only === f} className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-semibold ${only === f ? 'border-midnight bg-midnight text-white' : 'border-slate/20 text-slate'}`} onClick={() => setOnly(f)}>
              {f === 'all' ? t('c578f.ntc.all', { count: data.notices.length }) : `${t(`ntc.status.${f}` as MessageKey)} · ${data.notices.filter((n) => n.status === f).length}`}
            </button>
          ))}
        </div>
      )}
      {data.notices.length === 0 ? (
        <p data-notices-empty className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('ntc.none')}</p>
      ) : (
        <ul className="grid items-start gap-2 lg:grid-cols-2 2xl:grid-cols-3">
          {data.notices.filter((n) => only === 'all' || n.status === only).map((n) => (
            <li key={n.notice_id} data-notice={n.status} className="flex flex-col gap-2 rounded-md border border-slate/10 p-3 text-sm text-slate">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={VARIANT[n.status]}>{t(`ntc.status.${n.status}` as MessageKey)}</Badge>
                <span className="font-bold">{n.class_name ?? t('ntc.allClasses')}</span>
                <span className="text-slate/70">{t('ntc.by', { name: n.written_by_name ?? '', when: when.format(new Date(n.written_at)) })}</span>
              </div>
              <p className="whitespace-pre-wrap break-words">{n.body}</p>
              {n.status === 'sent' && (
                <p data-notice-channels className="font-semibold">
                  {t('ntc.channels', { inApp: n.in_app, byEmail: n.by_email, whatsapp: data.whatsappLive || n.on_its_way + n.delivered + n.held > 0 ? t('ntc.channels.whatsapp.n', { count: n.on_its_way + n.delivered }) : t('ntc.channels.whatsapp.off') })}
                </p>
              )}
              {n.status === 'sent' && (data.whatsappLive || n.on_its_way + n.delivered + n.held > 0) && <p data-notice-counts className="font-semibold">{t('ntc.counts', { onItsWay: n.on_its_way, delivered: n.delivered, read: n.read, held: n.held })}</p>}
              {n.status === 'rejected' && <p className="font-semibold">{t('ntc.rejectedWhy', { name: n.decided_by_name ?? '', reason: n.reject_reason ?? '' })}</p>}
              {n.status === 'waiting' && !data.mayDecide && <p className="text-slate/70">{t('ntc.waitingWhy')}</p>}
              {n.status === 'waiting' && data.mayDecide && (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" data-notice-approve disabled={busy} className={PRIMARY} onClick={() => void send(`/api/app/communication/notices/${n.notice_id}`, { action: 'approve' }, (r) => ((r.inApp ?? 0) + (r.byEmail ?? 0) > 0 ? t('ntc.approved.channels', { inApp: r.inApp ?? 0, byEmail: r.byEmail ?? 0, queued: r.queued ?? 0, held: r.held ?? 0, withoutNumber: r.withoutNumber ?? 0 }) : t('ntc.approved', { queued: r.queued ?? 0, held: r.held ?? 0, withoutNumber: r.withoutNumber ?? 0 })))}>
                      {t('ntc.approve')}
                    </button>
                    <button type="button" data-notice-reject disabled={busy} className={TAP} onClick={() => setRejecting(rejecting === n.notice_id ? null : n.notice_id)}>
                      {t('ntc.reject')}
                    </button>
                  </div>
                  {rejecting === n.notice_id && (
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                      <Input id="notice-reject-reason" label={t('ntc.reject.reason')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                      <button type="button" data-notice-reject-save disabled={busy || !reason.trim()} className={TAP} onClick={() => void send(`/api/app/communication/notices/${n.notice_id}`, { action: 'reject', reason }, () => t('ntc.rejected'))}>
                        {t('ntc.reject.save')}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
