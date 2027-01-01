'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/family/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { COMPLAINT_MAX, LEAVE_REASONS, type EventAnswer, type LeaveReason, type TellSchool as Told } from '@/lib/contracts/school-link';
import { fill, type Words } from '@/lib/family/fill';
import { sameInkOnBothSides } from '@/lib/family/day-text';
import { familyApi } from '../client';
import { SchoolText } from '../SchoolText';

// What a parent tells the school about one child (C689): leave, in three taps with nothing to type, and a complaint in
// their own words with the school's answer under it. On the parent's phone, without the PIN. A part the school has
// switched off is not drawn. One form is open at a time.
const dayMonth = (iso: string, lang: 'en' | 'hi') =>
  sameInkOnBothSides(new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)));
const CHIP = 'fam-press inline-flex min-h-[44px] items-center rounded-full border-2 px-4 text-base font-semibold';
const chip = (on: boolean) => `${CHIP} ${on ? 'border-ink bg-ink text-white' : 'border-slate/20 bg-white text-slate'}`;
const QUIET = 'inline-flex min-h-[44px] items-center self-start font-semibold text-ink underline underline-offset-2';
const LEAVE_ERRORS: Record<string, string> = { already: 'c689.leave.already', bad_days: 'c689.leave.badDays' };
const COMPLAINT_ERRORS: Record<string, string> = { already: 'c689.say.already', too_many: 'c689.say.tooMany' };

export function TellSchool({ w, lang, linkId, studentId, today }: { w: Words; lang: 'en' | 'hi'; linkId: string; studentId: string; today: string }) {
  const [told, setTold] = useState<Told | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<'leave' | 'say' | null>(null);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [reason, setReason] = useState<LeaveReason>('sick');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  // A late answer for the child shown before is dropped.
  const asked = useRef('');
  const load = useCallback(async () => {
    const mine = `${linkId}:${studentId}`;
    asked.current = mine;
    const r = await familyApi<Told>(`/api/family/school/tell?linkId=${linkId}&studentId=${studentId}`, 'GET');
    if (asked.current !== mine) return;
    setFailed(!r.ok);
    if (r.ok) setTold(r.data);
  }, [linkId, studentId]);
  useEffect(() => {
    void load();
  }, [load]);
  const send = async (path: string, method: 'POST' | 'DELETE', body: Record<string, unknown>, said: string, errors: Record<string, string>) => {
    setBusy(true);
    setError('');
    setDone('');
    const r = await familyApi(path, method, { linkId, ...body });
    setBusy(false);
    if (!r.ok) return setError(w[errors[r.error ?? ''] ?? 'fam.school.saveError']);
    setDone(w[said]);
    setOpen(null);
    setText('');
    await load();
  };
  const show = (what: 'leave' | 'say') => {
    setOpen(what);
    setError('');
    setDone('');
  };
  if (failed && !told) return <p role="alert" className="text-sm font-semibold text-slate">{w['c689.tell.failed']}</p>;
  if (!told || (!told.leave && !told.complaints)) return null;
  const days = (a: string, b: string) => (a === b ? dayMonth(a, lang) : `${dayMonth(a, lang)} – ${dayMonth(b, lang)}`);
  return (
    <div data-tell-school className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-slate">{w['c689.tell.title']}</p>
      {done && <p role="status" data-tell-done className="rounded-lg bg-emerald/10 px-3 py-2 text-base font-semibold text-slate">{done}</p>}
      {error && <p role="alert" className="text-sm font-semibold text-red-800">{error}</p>}
      {told.leave && told.leave.length > 0 && (
        <ul className="flex flex-col gap-2">
          {told.leave.map((n) => (
            <li key={n.leaveId} data-leave-note className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-slate/5 px-3 py-2 text-base text-slate">
              <span>{fill(w['c689.leave.told'], { days: days(n.from, n.to), why: w[`c689.leave.why.${n.reason}`] })}</span>
              <button type="button" disabled={busy} className={QUIET} onClick={() => void send('/api/family/school/leave', 'DELETE', { leaveId: n.leaveId }, 'c689.leave.takenBack', {})}>
                {w['c689.leave.takeBack']}
              </button>
            </li>
          ))}
        </ul>
      )}
      {told.complaints && told.complaints.length > 0 && (
        <ul className="flex flex-col gap-2">
          {told.complaints.map((c) => (
            <li key={c.complaintId} data-told-complaint={c.status} className="flex flex-col gap-1 rounded-lg bg-slate/5 px-3 py-2 text-base text-slate">
              <p className="whitespace-pre-line">
                <SchoolText text={c.text} />
              </p>
              <p className="text-sm">{fill(w[c.status === 'open' ? 'c689.say.open' : 'c689.say.closed'], { date: dayMonth(c.closedOn ?? c.openedOn, lang) })}</p>
              {c.answer && (
                <p className="whitespace-pre-line font-semibold">
                  <SchoolText text={c.answer} />
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {open === 'leave' && (
        <div data-leave-form className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Input id="fam-leave-from" type="date" label={w['c689.leave.from']} min={today} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} />
            <Input id="fam-leave-to" type="date" label={w['c689.leave.to']} min={from || today} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div role="group" aria-label={w['c689.leave.why']} className="flex flex-wrap gap-2">
            {LEAVE_REASONS.map((r) => (
              <button key={r} type="button" aria-pressed={reason === r} className={chip(reason === r)} onClick={() => setReason(r)}>
                {w[`c689.leave.why.${r}`]}
              </button>
            ))}
          </div>
          <Button data-leave-send disabled={busy || !from || !to || to < from} onClick={() => void send('/api/family/school/leave', 'POST', { studentId, from, to, reason }, 'c689.leave.done', LEAVE_ERRORS)}>
            {w['c689.leave.send']}
          </Button>
        </div>
      )}
      {open === 'say' && (
        <div data-say-form className="flex flex-col gap-3">
          <Textarea id="fam-say" label={w['c689.say.label']} rows={4} maxLength={COMPLAINT_MAX} value={text} onChange={(e) => setText(e.target.value)} />
          <Button data-say-send disabled={busy || !text.trim()} onClick={() => void send('/api/family/school/complaint', 'POST', { studentId, text }, 'c689.say.done', COMPLAINT_ERRORS)}>
            {w['c689.say.send']}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {told.leave && open !== 'leave' && (
          <Button variant="outline" data-leave-open onClick={() => show('leave')}>
            {w['c689.leave.open']}
          </Button>
        )}
        {told.complaints && open !== 'say' && (
          <Button variant="outline" data-say-open onClick={() => show('say')}>
            {w['c689.say.openForm']}
          </Button>
        )}
      </div>
    </div>
  );
}

// Coming or not, under an invitation still to come (C689). The newest tap counts, as a WhatsApp reply does.
export function EventAnswerButtons({ w, linkId, studentId, eventId, first }: { w: Words; linkId: string; studentId: string; eventId: string; first: EventAnswer | null }) {
  const [answer, setAnswer] = useState(first);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const say = async (next: EventAnswer) => {
    setBusy(true);
    setFailed(false);
    const r = await familyApi('/api/family/school/event', 'POST', { linkId, studentId, eventId, answer: next });
    setBusy(false);
    if (r.ok) setAnswer(next);
    else setFailed(true);
  };
  return (
    <div data-event-answer={answer ?? 'none'} className="flex flex-wrap items-center gap-2 pt-2">
      {(['yes', 'no'] as const).map((a) => (
        <button key={a} type="button" disabled={busy} aria-pressed={answer === a} className={chip(answer === a)} onClick={() => void say(a)}>
          {w[`c689.event.${a}`]}
        </button>
      ))}
      {failed && <p role="alert" className="w-full text-sm font-semibold text-red-800">{w['fam.school.saveError']}</p>}
    </div>
  );
}
