'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TeachEmpty } from '@/components/app-ui/TeachEmpty';
import { useT } from '@/components/app-shell/LangContext';
import { useOffline } from '@/components/app-shell/OfflineContext';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { Icon } from '@/components/visual/Icons';
import type { TodayLesson } from '@/lib/academics/today-class';
import { explainError } from '@/lib/errors/catalogue';
import { TAUGHT_MARK, type TaughtMark } from '@/lib/offline/taught-sender';
import { indiaDate } from '@/lib/time/india';

// "Today's class" (C686): the three things a teacher writes after a class, on one card: what was taught, the homework,
// and the message to parents. The class, the next topics of the syllabus and the due date are filled in already. Save
// keeps the first two; the message is then written from them by the server and shown, and only the teacher's own tap on
// "Send to parents" sends it. Each part is saved by the route that has always saved it, so the rules are the same here.
// With no internet, what was taught waits on the phone as it does on "Taught today"; homework and sending need it.

type Day = { date: string; dueDate: string; parts: { homework: boolean; message: boolean }; lessons: TodayLesson[] };
type Draft = { topic: string; unitId: string | null; partial: boolean; homework: string; due: string };

const CARD = 'flex flex-col gap-3 rounded-2xl border border-slate/10 bg-white p-4 shadow-sm';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire';
const PRIMARY = `min-h-[48px] w-full rounded-md bg-sapphire px-6 text-base font-semibold text-white disabled:opacity-60 sm:w-auto sm:self-start ${FOCUS}`;
const LINK = `inline-flex min-h-[44px] items-center self-start text-sm font-semibold text-sapphire underline ${FOCUS}`;
const keyOf = (l: Pick<TodayLesson, 'classId' | 'subjectId'>) => `${l.classId}:${l.subjectId}`;
const nameOf = (l: TodayLesson) => `${l.className} ${l.subjectName}`;
const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
// What the card starts with: what is already recorded for today, and no homework typed yet.
const draftOf = (l: TodayLesson, due: string): Draft => ({ topic: l.taught?.topic ?? '', unitId: l.taught?.unitId ?? null, partial: l.taught?.status === 'partial', homework: '', due });

export function TodayClassView({ initial }: { initial?: string }) {
  const { t, lang } = useT();
  const { ready, queue } = useOffline();
  const toast = useToast();
  const [day, setDay] = useState<Day | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'offline' | 'failed'>('loading');
  const [current, setCurrent] = useState(initial ?? '');
  // What is typed and not saved, for each lesson, so looking at another class loses nothing.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<'save' | 'send' | null>(null);
  const [problem, setProblem] = useState('');
  const title = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async (): Promise<Day | null> => {
    const res = await fetch('/api/app/today-class').catch(() => null);
    if (!res?.ok) {
      setState((s) => (s === 'ready' ? s : res ? 'failed' : 'offline'));
      return null;
    }
    const body: Day | null = await res.json().catch(() => null);
    if (!body) {
      setState((s) => (s === 'ready' ? s : 'failed'));
      return null;
    }
    setDay(body);
    setState('ready');
    return body;
  }, []);

  // The lesson shown: the one asked for, else the first of today with nothing written, else the first of today.
  const open = useCallback((d: Day, want: string) => {
    const today = d.lessons.filter((l) => l.today);
    const lesson = d.lessons.find((l) => keyOf(l) === want) ?? today.find((l) => !l.taught) ?? today[0];
    setCurrent(lesson ? keyOf(lesson) : '');
    setProblem('');
  }, []);

  useEffect(() => {
    void load().then((d) => d && open(d, initial ?? ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  // A page left open overnight on a phone: when it is looked at again on another day, it becomes that day's.
  const date = day?.date;
  useEffect(() => {
    if (!date) return;
    const look = () => {
      if (document.visibilityState !== 'visible' || indiaDate() === date) return;
      void load().then((d) => {
        if (!d) return;
        setDrafts({});
        open(d, '');
      });
    };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [date, load, open]);

  if (state === 'loading') {
    return (
      <p role="status" lang={lang} className="text-sm text-slate/70">
        {t('tc.loading')}
      </p>
    );
  }
  if (state === 'offline') {
    return (
      <p role="status" lang={lang} data-today-class-offline className="rounded-md bg-tangerine/10 px-3 py-2 text-sm font-semibold text-slate">
        {t('tc.offline')}{' '}
        <Link href="/app/syllabus?tab=today" className="underline">
          {t('taught.page.title')}
        </Link>
      </p>
    );
  }
  if (state === 'failed' || !day) return <TeachEmpty id="not-loaded" />;
  if (day.lessons.length === 0) return <TeachEmpty id="taught-today-teacher" />;

  const lessons = day.lessons;
  const today = lessons.filter((l) => l.today);
  const others = lessons.filter((l) => !l.today);
  const lesson = lessons.find((l) => keyOf(l) === current) ?? null;
  const draft = lesson ? (drafts[current] ?? draftOf(lesson, day.dueDate)) : null;
  const type = (change: Partial<Draft>) => draft && setDrafts((all) => ({ ...all, [current]: { ...draft, ...change } }));

  const choose = (l: TodayLesson) => {
    open(day, keyOf(l));
    requestAnimationFrame(() => title.current?.focus());
  };

  const topic = draft?.topic.trim().replace(/\s+/g, ' ') ?? '';
  const homework = draft?.homework.trim().replace(/\s+/g, ' ') ?? '';
  // A lesson recorded as not taught or moved (on "Taught today") stays so until its topic is changed here.
  const other = lesson?.taught && !['taught', 'partial'].includes(lesson.taught.status) && topic === lesson.taught.topic ? lesson.taught.status : 'taught';
  const status = draft?.partial ? 'partial' : other;
  // What is on the card and not saved yet.
  const topicChanged = Boolean(lesson && topic && (topic !== lesson.taught?.topic || status !== lesson.taught?.status));
  // Recorded before the school had messages switched on: saving it again has the message written.
  const noMessageYet = Boolean(day.parts.message && topic && lesson?.taught && !lesson.message && lesson.taught.status !== 'not_taught');
  const changed = topicChanged || homework !== '';

  async function save() {
    if (!day || !lesson || !draft) return;
    setProblem('');
    if (!changed && !noMessageYet) {
      setProblem(t('tc.nothing'));
      document.getElementById('tc-topic')?.focus();
      return;
    }
    setBusy('save');
    if (topicChanged || noMessageYet) {
      // The syllabus topic tapped stays linked only while the words are still that topic's.
      const known = [...lesson.next, ...(lesson.taught?.unitId ? [{ unitId: lesson.taught.unitId, topic: lesson.taught.topic }] : [])];
      const unitId = known.find((u) => u.unitId === draft.unitId && u.topic === topic)?.unitId ?? null;
      const mark: TaughtMark = { classId: lesson.classId, subjectId: lesson.subjectId, topic, status, unitId, note: lesson.taught?.note ?? null };
      const res = await fetch('/api/app/syllabus', json('PUT', { ...mark, date: day.date })).catch(() => null);
      if (!res) {
        const kept = ready ? await queue(TAUGHT_MARK, day.date, mark).catch(() => null) : null;
        setBusy(null);
        setProblem(t(!kept ? 'taught.notSaved' : homework ? 'tc.queued' : 'tc.queuedOnly'));
        return;
      }
      if (!res.ok) {
        setBusy(null);
        setProblem(explainError(await res.json().catch(() => null), t('taught.notSaved'), lang, res.status));
        return;
      }
    }
    if (homework) {
      const res = await fetch('/api/app/homework', json('POST', { subjectId: lesson.subjectId, classIds: [lesson.classId], title: homework, details: '', dueDate: draft.due })).catch(() => null);
      if (!res?.ok) {
        const code = ((await res?.json().catch(() => null)) as { code?: string } | null)?.code;
        // If only the answer was lost on the way, the homework is there when read again, and must not be set twice.
        const given = (l: TodayLesson | undefined) => Boolean(l?.homework.some((h) => h.title === homework));
        const after = (await load())?.lessons.find((l) => keyOf(l) === current);
        if (res || given(lesson) || !given(after)) {
          setBusy(null);
          setProblem(code === 'due_date' ? t('hw.set.badDate') : t(topicChanged ? 'tc.homeworkOnly' : res ? 'hw.set.failed' : 'hw.needsNetwork'));
          return;
        }
      }
    }
    // The card shows what the server holds now; if it cannot be read just now, only the homework box is emptied.
    const fresh = await load();
    setDrafts(({ [current]: done, ...rest }) => (fresh ? rest : { ...rest, [current]: { ...(done ?? draft), homework: '' } }));
    setBusy(null);
    toast.show(t('tc.saved'), 'success');
  }

  // The teacher has the words in front of them: this tap marks the message ready and sends it, in one step on the server.
  // If the words there are not the ones on the screen (changed on another phone meanwhile), nothing is sent and they are shown.
  async function send() {
    if (!day || !lesson?.message) return;
    setProblem('');
    setBusy('send');
    const shown = lesson.message;
    const res = await fetch(`/api/app/pulse-drafts/${shown.pulseId}`, json('POST', { action: 'send', shown: { en: shown.en, hi: shown.hi } })).catch(() => null);
    const code = res?.ok ? undefined : ((await res?.json().catch(() => null)) as { code?: string } | null)?.code;
    const now = (await load())?.lessons.find((l) => keyOf(l) === current)?.message;
    setBusy(null);
    // Sent, now or from another phone, also when only the answer was lost: the card itself says so, with the numbers, and
    // nothing covers "Next class".
    if (res?.ok || code === 'already_sent' || now?.status === 'sent') return;
    setProblem(t(code === 'moved' ? 'tc.message.moved' : code === 'nobody' ? 'pc.send.nobody' : code === 'words_missing' ? 'pc.wordsMissing' : 'pc.failed'));
  }

  const chip = (l: TodayLesson) => {
    const on = keyOf(l) === current;
    return (
      <li key={keyOf(l)} className="shrink-0">
        <button
          type="button"
          data-lesson-chip={keyOf(l)}
          aria-pressed={on}
          disabled={busy !== null}
          onClick={() => choose(l)}
          className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${FOCUS} ${on ? 'border-sapphire bg-sapphire/10 text-sapphire' : 'border-slate/20 bg-white text-slate'}`}
        >
          {nameOf(l)}
          {l.taught && (
            <>
              <Icon name="check" className="h-4 w-4 text-emerald-text" aria-hidden="true" />
              <span className="sr-only">{t('tc.written')}</span>
            </>
          )}
        </button>
      </li>
    );
  };

  const dayWords = (iso: string) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${iso}T00:00:00Z`));
  const message = lesson?.message ?? null;
  const next = lesson?.taught && !changed ? today.find((l) => !l.taught) : undefined;

  return (
    <div lang={lang} data-today-class className="flex max-w-3xl flex-col gap-4">
      {today.length > 1 && (
        <ul aria-label={t('tc.pick')} className="flex gap-2 overflow-x-auto pb-1">
          {today.map(chip)}
        </ul>
      )}
      {today.length === 0 && !lesson && <p className="text-base text-slate">{t('tc.noneToday')}</p>}

      {lesson && draft && (
        <section aria-labelledby="tc-lesson" data-lesson={keyOf(lesson)} className="flex flex-col gap-4">
          <div className={CARD}>
            <h2 id="tc-lesson" ref={title} tabIndex={-1} className="text-lg font-extrabold text-slate outline-none">
              {nameOf(lesson)}
            </h2>
            {lesson.next.length > 0 && !lesson.taught && (
              <fieldset data-next-topics className="flex flex-col gap-2">
                <legend className="pb-2 text-sm text-slate/70">{t('tc.suggest')}</legend>
                {lesson.next.map((u) => {
                  const on = draft.unitId === u.unitId && topic === u.topic;
                  return (
                    <button
                      key={u.unitId}
                      type="button"
                      aria-pressed={on}
                      disabled={busy !== null}
                      onClick={() => type({ topic: u.topic, unitId: u.unitId })}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-4 py-2 text-left text-base font-semibold ${FOCUS} ${on ? 'border-sapphire bg-sapphire/10 text-sapphire' : 'border-slate/20 bg-white text-slate'}`}
                    >
                      <span className="min-w-0">{u.chapter === u.topic ? u.topic : `${u.chapter}: ${u.topic}`}</span>
                      {on && <Icon name="check" className="h-5 w-5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </fieldset>
            )}
            {other !== 'taught' && <p className="text-sm font-semibold text-slate">{t(other === 'delayed' ? 'taught.status.delayed' : 'taught.status.not_taught')}</p>}
            <Input id="tc-topic" disabled={busy !== null} label={t('tc.taught')} maxLength={200} value={draft.topic} onChange={(e) => type({ topic: e.target.value })} />
            <Checkbox id="tc-partial" disabled={busy !== null} label={t('tc.partial')} checked={draft.partial} onChange={(e) => type({ partial: e.target.checked })} />
          </div>

          {day.parts.homework && (
            <div className={CARD}>
              <h3 className="text-base font-bold text-slate">{t('tc.homework')}</h3>
              {lesson.homework.map((h, i) => (
                <p key={i} data-homework-given className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">
                  {t('tc.given', { title: h.title, date: dayWords(h.dueDate) })}
                </p>
              ))}
              <Input id="tc-homework" disabled={busy !== null} label={t(lesson.homework.length > 0 ? 'tc.another' : 'hw.what')} maxLength={120} helperText={lesson.homework.length > 0 ? undefined : t('tc.homework.hint')} value={draft.homework} onChange={(e) => type({ homework: e.target.value })} />
              {homework && (
                <div className="w-full max-w-xs">
                  <Input id="tc-due" disabled={busy !== null} type="date" label={t('hw.due')} min={day.date} value={draft.due} onChange={(e) => type({ due: e.target.value })} />
                </div>
              )}
            </div>
          )}

          {problem && (
            <p role="alert" data-today-class-problem className="rounded-md border border-red-800/30 bg-white px-3 py-2 text-sm font-semibold text-red-800">
              {problem}
            </p>
          )}

          {(changed || noMessageYet || !lesson.taught) && (
            <button type="button" data-save-lesson disabled={busy !== null} onClick={() => void save()} className={PRIMARY}>
              {t('tc.save')}
            </button>
          )}

          {day.parts.message && (
            <div className={CARD} data-lesson-message={message?.status ?? 'none'}>
              <h3 className="text-base font-bold text-slate">{t('tc.message')}</h3>
              {!message ? (
                <p className="text-sm text-slate/70">{t(lesson.taught?.status === 'not_taught' ? 'tc.message.none' : 'tc.message.later')}</p>
              ) : (
                <>
                  <p data-message-words className="whitespace-pre-line rounded-xl bg-off-white px-4 py-3 text-base text-slate">
                    {(lang === 'hi' && message.hi) || message.en}
                  </p>
                  {message.status === 'sent' ? (
                    <p data-message-sent role="status" className="text-sm font-semibold text-emerald-text">
                      {message.queued > 0 || message.understood + message.needsHelp > 0 ? t('pc.sent.summary', { queued: message.queued, held: message.held, understood: message.understood, help: message.needsHelp }) : t('tc.sent.app', { held: message.held })}
                    </p>
                  ) : changed ? (
                    <p className="text-sm text-slate/70">{t('tc.message.changed')}</p>
                  ) : (
                    <>
                      <button type="button" data-send-message disabled={busy !== null} onClick={() => void send()} className={PRIMARY}>
                        {t('pc.send')}
                      </button>
                      <p className="text-sm text-slate/70">{t('tc.message.until')}</p>
                      <Link href="/app/pulse" className={LINK}>
                        {t('tc.message.change')}
                      </Link>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {next ? (
            <button type="button" data-next-lesson disabled={busy !== null} onClick={() => choose(next)} className={`min-h-[48px] self-start rounded-md border border-sapphire bg-white px-5 text-base font-semibold text-sapphire ${FOCUS}`}>
              {t('tc.next', { name: nameOf(next) })}
            </button>
          ) : (
            lesson.taught &&
            !changed && (
              <p data-all-written className="text-base font-semibold text-slate">
                {t('tc.allDone')}{' '}
                <Link href="/app/my-day" className={`text-sapphire underline ${FOCUS}`}>
                  {t('tc.back')}
                </Link>
              </p>
            )
          )}

          <div className="flex flex-col">
            {day.parts.homework && (
              <Link href="/app/homework?set=1" className={LINK}>
                {t('tc.homework.more')}
              </Link>
            )}
            <Link href="/app/syllabus?tab=today" className={LINK}>
              {t('tc.other')}
            </Link>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <details data-other-lessons open={!lesson} className="rounded-2xl border border-slate/10 bg-white px-4 py-1">
          <summary className={`flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-sapphire ${FOCUS}`}>{t('tc.others')}</summary>
          <ul className="flex flex-wrap gap-2 pb-3 pt-1">{others.map(chip)}</ul>
        </details>
      )}
    </div>
  );
}
