'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { readPlaceOnce, setCheckedIn } from '@/lib/staff/presence-client';

// The Attendance button in the bar of every staff screen (C572, FEAT-TCH-01). It shows where the day stands (Check in,
// Check out, or the time it was done) and nothing is ever marked by opening the app: only a tap here reads the place
// of the phone, once, and sends it. After checking in the person may turn location off; nothing is tracked. The
// server decides: the distance, the accuracy and the radius are its own, never a flag from this screen.

type Today = { state: 'off' | 'needs_consent' | 'on_leave' | 'not_in' | 'in' | 'done'; status: string | null; firstInAt: string | null; lastOutAt: string | null; radiusM: number };
type Note = { ok: boolean; text: string } | null;

const BTN = 'inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate/30 bg-white px-4 text-sm font-bold text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal';
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';

// The button is drawn in more than one place (My Day on a phone, and the menu): after a check-in, a check-out or a yes,
// every copy on the page reads the day again, so they never disagree (C683).
const CHANGED = 'nca:attendance-changed';

export function AttendanceButton() {
  const { t, lang } = useWords();
  const [today, setToday] = useState<Today | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [lastKind, setLastKind] = useState<'in' | 'out'>('in');
  const panel = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/staff/presence/today').catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Today | null) : null;
    if (got) {
      setToday(got);
      setCheckedIn(got.state === 'in');
    }
  }, []);
  useEffect(() => {
    void load();
    const again = () => void load();
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, [load]);
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>('button,a')?.focus();
  }, [open]);

  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');

  // What the server refused, in the person's words, with the distance when that is the reason.
  const refusal = (body: { code?: string; distanceM?: number; radiusM?: number } | null): string => {
    switch (body?.code) {
      case 'outside': return t('pres.btn.err.outside', { distance: body.distanceM ?? 0, radius: body.radiusM ?? 0 });
      case 'accuracy': return t('pres.btn.err.accuracy');
      case 'spoofed': return t('pres.btn.err.spoofed');
      case 'on_leave': return t('pres.btn.err.onLeave');
      case 'already_in': return t('pres.btn.err.alreadyIn');
      case 'already_done': return t('pres.btn.err.alreadyDone');
      case 'not_in': return t('pres.btn.err.notIn');
      case 'office_recorded': return t('pres.btn.err.officeRecorded');
      case 'no_consent': return t('pres.btn.err.noConsent');
      default: return t('pres.btn.err.other');
    }
  };

  // The one reading, at the tap; then one request.
  const send = async (kind: 'in' | 'out') => {
    setBusy(true);
    setNote(null);
    setLastKind(kind);
    const read = await readPlaceOnce();
    if (!read.ok) {
      setBusy(false);
      setNote({ ok: false, text: t(read.why === 'denied' ? 'pres.btn.err.denied' : read.why === 'timeout' ? 'pres.btn.err.timeout' : 'pres.btn.err.unavailable') });
      return;
    }
    const res = await fetch(`/api/app/staff/presence/check-${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ geo: read.place }) }).catch(() => null);
    const body = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (res?.ok) setNote({ ok: true, text: t(kind === 'in' ? (body?.status === 'late' ? 'pres.btn.ok.inLate' : 'pres.btn.ok.in') : 'pres.btn.ok.out', { distance: body?.distanceM ?? 0 }) });
    else setNote({ ok: false, text: refusal(body) });
    window.dispatchEvent(new Event(CHANGED));
  };

  const consent = async () => {
    setBusy(true);
    const res = await fetch('/api/app/staff/presence/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ granted: true }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, text: t('pres.btn.err.other') });
    await load();
    await send('in');
  };

  if (!today || today.state === 'off') return null;
  const label =
    today.state === 'done' ? t('pres.btn.done', { time: time(today.lastOutAt) })
    : today.state === 'in' ? t('pres.btn.checkOut')
    : today.state === 'on_leave' ? t('pres.btn.onLeave')
    : t('pres.btn.checkIn');

  return (
    <span data-attendance-button={today.state} className="relative inline-flex">
      <button type="button" className={BTN} aria-haspopup="dialog" aria-expanded={open} onClick={() => { setOpen((o) => !o); setNote(null); }}>
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${today.state === 'in' ? 'bg-emerald' : today.state === 'done' ? 'bg-slate/50' : 'bg-tangerine'}`} />
        {label}
      </button>
      {open && (
        <div ref={panel} role="dialog" aria-label={t('pres.btn.title')} lang={lang} className="fixed inset-x-3 top-16 z-50 mx-auto flex max-w-md flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate shadow-lg">
          <h2 className="text-base font-bold">{t('pres.btn.title')}</h2>
          {today.state === 'needs_consent' && (
            <>
              <p className="font-semibold">{t('pres.notice.title')}</p>
              <p>{t('pres.notice.body')}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={PRIMARY} disabled={busy} onClick={consent}>{t('pres.notice.accept')}</button>
                <button type="button" className={TAP} onClick={() => setOpen(false)}>{t('pres.notice.later')}</button>
              </div>
            </>
          )}
          {today.state === 'not_in' && (
            <>
              <p>{t('pres.btn.explainIn', { radius: today.radiusM })}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={PRIMARY} disabled={busy} onClick={() => send('in')}>{busy ? t('pres.btn.reading') : t('pres.btn.checkIn')}</button>
              </div>
            </>
          )}
          {today.state === 'in' && (
            <>
              <p>{t('pres.btn.since', { time: time(today.firstInAt) })}</p>
              <p className="text-slate/70">{t('pres.btn.explainOut')}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={PRIMARY} disabled={busy} onClick={() => send('out')}>{busy ? t('pres.btn.reading') : t('pres.btn.checkOut')}</button>
              </div>
            </>
          )}
          {today.state === 'done' && <p>{t('pres.btn.doneLine', { from: time(today.firstInAt), to: time(today.lastOutAt) })}</p>}
          {today.state === 'on_leave' && <p>{t('pres.btn.onLeaveLine')}</p>}
          {note && (
            <p role={note.ok ? 'status' : 'alert'} data-attendance-note={note.ok ? 'ok' : 'fail'} className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-emerald/15' : 'bg-tangerine/10'}`}>{note.text}</p>
          )}
          {note && !note.ok && (
            <button type="button" className={TAP} disabled={busy} onClick={() => send(lastKind)}>{t('pres.btn.turnOnLocation')}</button>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/app/my-attendance" className="min-h-[44px] content-center font-semibold text-royal underline" onClick={() => setOpen(false)}>{t('pres.btn.mine')}</Link>
            <button type="button" className={TAP} onClick={() => setOpen(false)}>{t('pres.btn.close')}</button>
          </div>
        </div>
      )}
    </span>
  );
}

