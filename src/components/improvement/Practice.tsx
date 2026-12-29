'use client';

import { useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { usePrint } from '@/components/free-tools/PrintPortal';
import { useToast } from '@/components/ui/Toast';
import { t as say } from '@/lib/i18n';
import type { GroupView } from '@/lib/improvement/groups';
import type { WrittenQuestion } from '@/lib/improvement/practice';
import { CARD, PRIMARY, QUIET, subjectKey } from './ImprovementView';

// Written practice (C670): one chapter's short and long questions as a sheet for each child, and the answers for the
// teacher on a sheet of their own.

type Lang = 'en' | 'hi';

export function Practice({ group }: { group: GroupView }) {
  const { t, lang } = useT();
  const toast = useToast();
  const { print, portal } = usePrint();
  const [key, setKey] = useState(group.chapters[0]?.key ?? '');
  const [busy, setBusy] = useState(false);
  const chapter = group.chapters.find((c) => c.key === key);
  if (!chapter) return null;

  async function printIn(l: Lang, answers: boolean) {
    setBusy(true);
    const res = await fetch(`/api/app/exams/improvement/${group.groupId}/practice?chapter=${encodeURIComponent(key)}`, { cache: 'no-store' }).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as { questions: WrittenQuestion[] } | null) : null;
    setBusy(false);
    if (!got) return toast.show(t('imp.failed'), 'danger');
    if (!got.questions.length) return toast.show(t('imp.practice.none'), 'danger');
    print(<Sheet questions={got.questions} lang={l} answers={answers} title={`${group.className} · ${say(l, subjectKey(group.subject))}`} chapter={`${chapter!.number}. ${chapter!.title[l]}`} />);
  }
  return (
    <div className={CARD} data-imp-practice>
      {portal}
      <h3 className="text-base font-bold">{t('imp.practice')}</h3>
      <p>{t('imp.practice.how')}</p>
      <label className="flex flex-col gap-1 font-semibold">
        {t('imp.practice.chapter')}
        <select className="h-12 w-full max-w-md rounded-md border border-slate/30 bg-white px-3 text-base font-normal" value={key} onChange={(e) => setKey(e.target.value)}>
          {group.chapters.map((c) => <option key={c.key} value={c.key}>{`${c.number}. ${c.title[lang]}`}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-imp-practice-print className={PRIMARY} disabled={busy} onClick={() => void printIn('en', false)}>{t('imp.print.en')}</button>
        <button type="button" className={QUIET} disabled={busy} onClick={() => void printIn('hi', false)}>{t('imp.print.hi')}</button>
        <button type="button" data-imp-practice-answers className={QUIET} disabled={busy} onClick={() => void printIn(lang, true)}>{t('imp.practice.answers')}</button>
      </div>
    </div>
  );
}

function Sheet({ questions, lang, answers, title, chapter }: { questions: WrittenQuestion[]; lang: Lang; answers: boolean; title: string; chapter: string }) {
  return (
    <div lang={lang} style={{ color: '#000', fontSize: '12pt', lineHeight: 1.45 }}>
      <p style={{ fontSize: '15pt', fontWeight: 700 }}>{title}</p>
      <p>{`${say(lang, answers ? 'imp.practice.answersTitle' : 'imp.practice')} · ${chapter}`}</p>
      {answers ? <p style={{ margin: '8pt 0' }}>{say(lang, 'imp.practice.marking')}</p> : <p style={{ margin: '10pt 0' }}>{`${say(lang, 'imp.paper.name')} ______________________   ${say(lang, 'imp.paper.date')} ______________`}</p>}
      <ol>
        {questions.map((q, i) => (
          <li key={i} style={{ breakInside: 'avoid', marginBottom: '10pt' }}>
            <p style={{ fontWeight: 600 }}>{`${i + 1}. ${q.q[lang]} (${say(lang, 'imp.practice.marks', { n: q.marks })})`}</p>
            {answers ? (
              <>
                <p style={{ whiteSpace: 'pre-line' }}>{q.model[lang]}</p>
                <ul style={{ paddingLeft: '16pt', listStyle: 'square' }}>{q.points.map((p, j) => <li key={j}>{p[lang]}</li>)}</ul>
              </>
            ) : (
              Array.from({ length: q.long ? 7 : 3 }, (_, j) => <div key={j} style={{ borderBottom: '1px solid #777', height: '22pt' }} />)
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
