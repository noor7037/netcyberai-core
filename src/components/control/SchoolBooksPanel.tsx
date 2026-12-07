'use client';

import { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { PRIMARY, SECTION } from '@/components/exams/SchemeParts';
import { Select } from '@/components/ui/Select';

// Control → a school → Academics: the school's own books (C561). A school that teaches a class and subject from a
// publisher's book adopts it here, and can write its lessons into the syllabus map of every section of that class.

type Adoption = { classLevel: number; subject: string; bookId: string; setAt: string };
type Choice = { id: string; title: string; classLevel: number; subject: string; chapters: number };
type Data = { adoptions: Adoption[]; choices: Choice[]; answerKeys: number };
type Wrote = { classes: { left: boolean }[]; subjectMade: boolean; subjectName: string | null } | null;

const subjectName = (id: string) => id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function SchoolBooksPanel({ schoolId }: { schoolId: string }) {
  const { t, lang } = useWords();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState('');
  const [syllabus, setSyllabus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; lines: string[] } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/control/schools/${schoolId}/books`, { cache: 'no-store' }).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as Data | null) : null;
    setFailed(!got);
    if (got) setData(got);
  }, [schoolId]);
  useEffect(() => {
    void load();
  }, [load]);

  const adopt = async () => {
    setBusy(true);
    setNote(null);
    const res = await fetch(`/api/control/schools/${schoolId}/books`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookId: choice, syllabus }) }).catch(() => null);
    const got = (res ? await res.json().catch(() => null) : null) as { syllabus?: Wrote } | null;
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, lines: [t('control.school.books.err')] });
    const lines = [t('control.school.books.adopted')];
    const w = got?.syllabus;
    if (w) {
      if (w.subjectMade && w.subjectName) lines.push(t('control.school.books.madeSubject', { subject: w.subjectName }));
      lines.push(t('control.school.books.wrote', { written: String(w.classes.filter((c) => !c.left).length), left: String(w.classes.filter((c) => c.left).length) }));
    }
    setNote({ ok: true, lines });
    setChoice('');
    await load();
  };

  const remove = async (a: Adoption) => {
    setBusy(true);
    setNote(null);
    const res = await fetch(`/api/control/schools/${schoolId}/books?classLevel=${a.classLevel}&subject=${encodeURIComponent(a.subject)}`, { method: 'DELETE' }).catch(() => null);
    setBusy(false);
    setNote(res?.ok ? { ok: true, lines: [t('control.school.books.removed')] } : { ok: false, lines: [t('control.school.books.err')] });
    await load();
  };

  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('empty.not-loaded.title')}</p>;
  if (!data) return null;
  const titleOf = (id: string) => data.choices.find((c) => c.id === id)?.title ?? id;
  return (
    <section lang={lang} data-school-books className={`${SECTION} text-sm text-slate`}>
      <div className="flex flex-wrap items-center gap-x-1">
        <h2 className="text-base font-bold">{t('control.school.books.title')}</h2>
        <InfoTip>{t('control.school.books.how')}</InfoTip>
      </div>
      {note && (
        <div role="status" className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>
          {note.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
      {data.adoptions.length === 0 ? (
        <p>{t('control.school.books.none')}</p>
      ) : (
        <ul className="flex flex-col gap-2" data-school-books-list>
          {data.adoptions.map((a) => {
            const c = data.choices.find((x) => x.id === a.bookId);
            return (
              <li key={`${a.classLevel}-${a.subject}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/15 px-3 py-2">
                <span>
                  <span className="font-semibold">{t('control.school.books.class', { level: String(a.classLevel), subject: subjectName(a.subject) })}</span>
                  {' · '}
                  {titleOf(a.bookId)}
                  {c ? ` · ${t('control.school.books.lessons', { count: String(c.chapters) })}` : ''}
                </span>
                <button type="button" className="min-h-[44px] rounded-md px-3 font-semibold text-red-800 underline-offset-2 hover:underline" disabled={busy} onClick={() => void remove(a)}>
                  {t('control.school.books.remove')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {data.adoptions.length > 0 && <p className="text-slate/80">{data.answerKeys > 0 ? t('control.school.books.keys', { count: String(data.answerKeys) }) : t('control.school.books.noKeys')}</p>}
      <div className="flex flex-col gap-2">
        <div className="min-w-0 sm:max-w-md">
          <Select id="school-book" label={t('control.school.books.pick')} value={choice} onChange={(e) => setChoice(e.target.value)}>
            <option value="">{t('control.school.books.pickNone')}</option>
            {data.choices.map((c) => (
              <option key={c.id} value={c.id}>
                {`${c.title} · ${t('control.school.books.class', { level: String(c.classLevel), subject: subjectName(c.subject) })}`}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex min-h-[44px] items-center gap-2">
          <input type="checkbox" className="h-5 w-5 shrink-0" checked={syllabus} onChange={(e) => setSyllabus(e.target.checked)} />
          <span>{t('control.school.books.syllabus')}</span>
        </label>
        <div>
          <button type="button" data-school-books-adopt className={PRIMARY} disabled={busy || !choice} onClick={() => void adopt()}>
            {t('control.school.books.adopt')}
          </button>
        </div>
      </div>
    </section>
  );
}
