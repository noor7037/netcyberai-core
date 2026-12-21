'use client';

import { useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { QUIET_ACTION } from '@/components/app-ui/ModulePage';
import { Panel } from '@/components/control/console/Console';
import type { ContentReports } from '@/lib/control/content-reports';
import type { MessageKey } from '@/lib/i18n';
import { BlockText } from './BlockText';

// What children marked wrong (C649): the lessons first, the ones most children marked on top, then the tutor's answers,
// newest first, each opened to read. "Dealt with" takes it off the list. No child's name or question is on this screen.

export function ContentReportsView({ initial }: { initial: ContentReports }) {
  const { t, tCount } = useWords();
  const [lessons, setLessons] = useState(initial.lessons);
  const [answers, setAnswers] = useState(initial.answers);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const close = async (id: string, body: { topicKey: string } | { reportId: string }) => {
    setBusy(id);
    setFailed(false);
    const res = await fetch('/api/control/content/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(null);
    // Already gone (another teacher dealt with it, or the chat was deleted) leaves the list too.
    if (!res || (!res.ok && res.status !== 404)) return setFailed(true);
    if ('topicKey' in body) setLessons((l) => l.filter((x) => x.topicKey !== body.topicKey));
    else setAnswers((a) => a.filter((x) => x.reportId !== body.reportId));
  };
  const place = (classLevel: number | null, subject: string | null) => (classLevel === null || !subject ? '' : t('control.reports.place', { cls: classLevel, subject: t(`fam.subject.${subject}` as MessageKey) }));
  const done = (id: string, body: { topicKey: string } | { reportId: string }) => (
    <button type="button" data-report-done={id} disabled={busy !== null} onClick={() => void close(id, body)} className={QUIET_ACTION}>
      {t('control.reports.done')}
    </button>
  );
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  return (
    <div className="flex flex-col gap-4 text-sm text-slate">
      <p role="status" className="font-semibold text-red-800 empty:hidden">
        {failed ? t('control.reports.failed') : ''}
      </p>
      <Panel id="marked-lessons" title={t('control.reports.lessons')} meta={String(lessons.length)} flush>
        {lessons.length === 0 && <p className="p-4">{t('control.reports.none')}</p>}
        <ul className="divide-y divide-slate/10">
          {lessons.map((l) => (
            <li key={l.topicKey} data-marked-lesson={l.topicKey} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="flex min-w-0 flex-1 basis-60 flex-col">
                <b className="text-base">{l.title ?? l.topicKey}</b>
                <span>{place(l.classLevel, l.subject)}</span>
                <span className="break-all text-slate/80">{l.topicKey}</span>
              </span>
              <span className="font-semibold">{tCount('control.reports.children', l.children)}</span>
              {done(l.topicKey, { topicKey: l.topicKey })}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel id="marked-answers" title={t('control.reports.answers')} meta={answers.length < initial.answersTotal && initial.answersTotal > initial.answers.length ? t('control.reports.newest', { n: answers.length, total: initial.answersTotal }) : String(answers.length)} flush>
        {answers.length === 0 && <p className="p-4">{t('control.reports.none')}</p>}
        <ul className="divide-y divide-slate/10">
          {answers.map((a) => (
            <li key={a.reportId} data-marked-answer={a.reportId} className="flex flex-col gap-3 px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="flex min-w-0 flex-1 basis-60 flex-col">
                  <b className="text-base">{place(a.classLevel, a.subject)}</b>
                  <span>{day(a.at)}</span>
                </span>
                {done(a.reportId, { reportId: a.reportId })}
              </div>
              <details className="rounded-md bg-off-white">
                <summary className="flex min-h-[44px] cursor-pointer items-center px-3 font-semibold text-royal underline">{t('control.reports.read')}</summary>
                <div lang={a.lang} className="flex flex-col gap-3 p-3">
                  {a.blocks.map((b, i) => (
                    <BlockText key={i} b={b} />
                  ))}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
