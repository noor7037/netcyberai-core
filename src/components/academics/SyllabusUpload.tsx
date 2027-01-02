'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Icon } from '@/components/visual/Icons';
import { CHAPTER_MAX, linesOf, TOPIC_MAX, type SheetList, type SheetProblem, type UploadChapter, type UploadClass, type UploadGroup, type UploadMode, type UploadSet } from '@/lib/academics/syllabus-upload';
import type { MessageKey } from '@/lib/i18n';
import { PICKER, PRIMARY, syllabusError, TAP } from './syllabus-parts';
import { SyllabusPages } from './SyllabusPages';

// A school's own syllabus (C722): from photos or a PDF of one subject's pages, typed, or from one spreadsheet for every
// class. Each way ends in something the person checks, then one save. A section that already has a syllabus keeps what
// was taught or used in a test, whichever way is chosen (syllabus-upload-store.ts).

type Way = 'pages' | 'sheet' | 'type';
type ChapterForm = { key: number; title: string; topics: string };
type Saved = { added: number; removed: number; stayed: number; already: number };
const PROBLEMS_SHOWN = 12;

let nextKey = 0;
const formOf = (c?: UploadChapter): ChapterForm => ({ key: (nextKey += 1), title: c?.title ?? '', topics: c?.topics.join('\n') ?? '' });
const topicsOf = (c: ChapterForm) => c.topics.split('\n').map((x) => x.trim()).filter(Boolean);

export function SyllabusUpload({ office }: { office: boolean }) {
  const { t, tCount, lang } = useT();
  const [groups, setGroups] = useState<UploadGroup[] | null>(null);
  const [way, setWay] = useState<Way | null>(null);
  const [level, setLevel] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapters, setChapters] = useState<ChapterForm[] | null>(null);
  const [skip, setSkip] = useState<string[]>([]); // the sections unticked
  const [sheet, setSheet] = useState<{ lists: SheetList[]; problems: SheetProblem[] } | null>(null);
  const [mode, setMode] = useState<UploadMode>('add');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);

  const load = async () => {
    const res = await fetch('/api/app/syllabus/upload', { cache: 'no-store' }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (Array.isArray(body?.groups)) setGroups(body.groups);
  };
  useEffect(() => {
    const again = () => void load();
    again();
    window.addEventListener('syllabus-changed', again);
    return () => window.removeEventListener('syllabus-changed', again);
  }, []);

  const begin = (next: Way | null) => {
    setWay(next);
    setLevel('');
    setSubjectId('');
    setChapters(null);
    setSkip([]);
    setSheet(null);
    setMode('add');
    setTried(false);
    setError('');
    setSaved(null);
  };

  if (!groups) return null;
  const group = groups.find((g) => g.level === level && g.subjectId === subjectId) ?? null;
  const levels = [...new Set(groups.map((g) => g.level))];
  const levelName = (l: string) => (/^\d+$/.test(l) ? `${t('c722.class')} ${l}` : l);
  const list = chapters;
  const classes: UploadClass[] = sheet ? sheet.lists.flatMap((l) => l.classes) : (group?.classes ?? []).filter((c) => !skip.includes(c.classId));
  // A spreadsheet's classes are asked about once each, whatever the subject.
  const have = [...new Set(classes.filter((c) => c.units > 0).map((c) => c.name))];
  const problemOf = (c: ChapterForm) => (!c.title.trim() ? 'c722.check.noTitle' : null);
  const longTopic = (c: ChapterForm) => topicsOf(c).some((x) => x.length > TOPIC_MAX);

  const readSheet = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    setSheet(null);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/app/syllabus/upload/sheet', { method: 'POST', body: form }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    if (res?.ok && Array.isArray(body?.lists)) setSheet(body);
    else setError(syllabusError({ t, lang }, res, body));
  };

  const save = async () => {
    setTried(true);
    if (!sheet && (!list?.length || list.some((c) => problemOf(c) || longTopic(c)))) return setError(list?.length ? '' : t('c722.err.empty'));
    const sets: UploadSet[] = sheet
      ? sheet.lists.map((l) => ({ subjectId: l.subjectId, classIds: l.classes.map((c) => c.classId), chapters: l.chapters }))
      : [{ subjectId, classIds: classes.map((c) => c.classId), chapters: list!.map((c) => ({ title: c.title, topics: topicsOf(c) })) }];
    setBusy(true);
    setError('');
    const res = await fetch('/api/app/syllabus/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sets, mode: have.length ? mode : 'add' }) }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(syllabusError({ t, lang }, res, body));
    begin(null);
    setSaved(body);
    window.dispatchEvent(new Event('syllabus-changed'));
  };

  const put = (key: number, change: Partial<ChapterForm>) => setChapters((list ?? []).map((c) => (c.key === key ? { ...c, ...change } : c)));

  return (
    <section id="own-syllabus" lang={lang} data-syllabus-upload={way ?? 'start'} aria-labelledby="own-syllabus-title" className="mb-4 flex scroll-mt-24 flex-col gap-4 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="own-syllabus-title" className="text-base font-bold">{t('c722.title')}</h2>
          <p className="max-w-prose text-slate/70">{t('c722.purpose')}</p>
        </div>
        {way && (
          <button type="button" data-syllabus-again className={TAP} disabled={busy} onClick={() => begin(null)}>
            {t('c722.again')}
          </button>
        )}
      </div>

      {saved && (
        <div role="status" data-syllabus-saved className="flex flex-col gap-1 rounded-md bg-off-white p-3">
          <p className="font-semibold text-emerald-text">{saved.added ? tCount('c722.done.added', saved.added) : t('c722.done.nothing')}</p>
          {saved.removed > 0 && <p>{tCount('c722.done.removed', saved.removed)}</p>}
          {saved.stayed > 0 && <p>{tCount('c722.done.stayed', saved.stayed)}</p>}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-md bg-off-white p-3">
          <p className="max-w-prose">{t('c722.none')}</p>
          {office && <Link href="/app/setup/subjects" className={TAP}>{t('c722.none.go')}</Link>}
        </div>
      ) : (
        !way && (
          <div className="flex flex-wrap gap-2">
            {(['pages', 'sheet', 'type'] as const).map((w, i) => (
              <button key={w} type="button" data-syllabus-way={w} className={i === 0 ? PRIMARY : TAP} onClick={() => begin(w)}>
                {t(`c722.way.${w}`)}
              </button>
            ))}
          </div>
        )
      )}

      {(way === 'type' || (way === 'pages' && !chapters)) && (
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <Select id="own-syllabus-class" label={t('c722.class')} value={level} onChange={(e) => { setLevel(e.target.value); setSubjectId(''); }}>
            <option value="">{t('c722.pick')}</option>
            {levels.map((l) => <option key={l} value={l}>{l}</option>)}
          </Select>
          <Select id="own-syllabus-subject" label={t('c722.subject')} value={subjectId} disabled={!level} onChange={(e) => {
            setSubjectId(e.target.value);
            setSkip([]);
            if (way === 'type' && e.target.value && !chapters) setChapters([formOf()]);
          }}>
            <option value="">{t('c722.pick')}</option>
            {groups.filter((g) => g.level === level).map((g) => <option key={g.subjectId} value={g.subjectId}>{g.subjectName}</option>)}
          </Select>
        </div>
      )}
      {way === 'pages' && group && !chapters && <SyllabusPages key={`${level}:${subjectId}`} classId={group.classes[0].classId} subjectId={subjectId} onRead={(read) => setChapters(read.map(formOf))} />}

      {way === 'sheet' && (
        <div className="flex flex-col gap-3">
          <p className="max-w-prose">{t('c722.sheet.how')}</p>
          <div className="flex flex-wrap gap-2">
            <a href="/api/app/syllabus/upload/sheet" download className={TAP}>{t('c722.sheet.blank')}</a>
            <label data-syllabus-sheet className={`${sheet ? TAP : PRIMARY} ${PICKER}`}>
              {t(busy && !sheet ? 'c722.sheet.reading' : 'c722.sheet.choose')}
              <input type="file" accept=".xlsx,.csv" disabled={busy} className="sr-only" onChange={(e) => { void readSheet(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          {sheet && <SheetCheck lists={sheet.lists} problems={sheet.problems} levelName={levelName} />}
        </div>
      )}

      {group && list && (
        <div data-syllabus-check className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-bold">{t(way === 'type' ? 'c722.type.title' : 'c722.check.title', { class: levelName(level), subject: group.subjectName })}</h3>
            <p className="max-w-prose text-slate/70">{t(way === 'type' ? 'c722.type.how' : 'c722.check.how')}</p>
          </div>
          <ol className="grid items-start gap-3 md:grid-cols-2">
            {list.map((c, i) => (
              <li key={c.key} data-chapter className="flex flex-col gap-3 rounded-md border border-slate/10 p-3">
                <Input id={`own-ch-${c.key}`} label={t('c722.check.chapter', { n: i + 1 })} maxLength={CHAPTER_MAX} value={c.title} error={tried && problemOf(c) ? t('c722.check.noTitle') : undefined} onChange={(e) => put(c.key, { title: e.target.value })} />
                <Textarea id={`own-tp-${c.key}`} label={t('c722.check.topics')} rows={Math.min(8, Math.max(2, c.topics.split('\n').length))} value={c.topics} error={tried && longTopic(c) ? t('c722.check.longTopic') : undefined} onChange={(e) => put(c.key, { topics: e.target.value })} />
                <button type="button" className={`${TAP} self-start`} onClick={() => setChapters(list.filter((x) => x.key !== c.key))}>{t('c722.check.remove', { n: i + 1 })}</button>
              </li>
            ))}
          </ol>
          <button type="button" data-syllabus-add className={`${TAP} self-start`} onClick={() => setChapters([...list, formOf()])}>
            <Icon name="plus" className="h-4 w-4" aria-hidden="true" />
            {t('c722.check.add')}
          </button>
          {group.classes.length > 1 && (
            <fieldset data-syllabus-sections className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <legend className="font-semibold">{t('c722.sections')}</legend>
              {group.classes.map((c) => (
                <label key={c.classId} className="flex min-h-[44px] items-center gap-2">
                  <input type="checkbox" className="h-5 w-5" checked={!skip.includes(c.classId)} onChange={(e) => setSkip(e.target.checked ? skip.filter((x) => x !== c.classId) : [...skip, c.classId])} />
                  {c.name}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      )}

      {((group && list) || (sheet && sheet.lists.length > 0)) && (
        <>
          {have.length > 0 && (
            <fieldset data-syllabus-mode className="flex flex-col">
              <legend className="font-semibold">{t('c722.mode.lead', { classes: have.join(', ') })}</legend>
              {(['add', 'replace'] as const).map((m) => (
                <label key={m} className="flex min-h-[44px] max-w-prose items-center gap-2">
                  <input type="radio" name="own-syllabus-mode" className="h-5 w-5 shrink-0" checked={mode === m} onChange={() => setMode(m)} />
                  <span>{t(`c722.mode.${m}`)}</span>
                </label>
              ))}
            </fieldset>
          )}
          <button type="button" data-syllabus-save className={`${PRIMARY} self-start`} disabled={busy || classes.length === 0} onClick={() => void save()}>
            {t(busy ? 'c722.saving' : 'c722.save')}
          </button>
        </>
      )}
      {error && <p role="alert" data-syllabus-error className="font-semibold text-red-800">{error}</p>}
    </section>
  );
}

// What the spreadsheet holds for each class and subject, opened to read, and the rows not understood.
function SheetCheck({ lists, problems, levelName }: { lists: SheetList[]; problems: SheetProblem[]; levelName: (level: string) => string }) {
  const { t, tCount } = useT();
  const where = (p: SheetProblem) => (p.row === 0 ? '' : `${p.tab ? t('c722.sheet.rowIn', { tab: p.tab, row: p.row }) : t('c722.sheet.row', { row: p.row })}: `);
  return (
    <div data-syllabus-sheet-check className="flex flex-col gap-3">
      {lists.length > 0 && <h3 className="font-bold">{t('c722.sheet.found')}</h3>}
      <ul className="flex flex-col gap-2">
        {lists.map((l) => (
          <li key={`${l.subjectId}:${l.classes.map((c) => c.classId).join()}`}>
            <details className="rounded-md border border-slate/10 px-3">
              <summary className="min-h-[44px] cursor-pointer py-3">
                <span className="font-semibold">{`${levelName(l.level)} · ${l.subjectName}`}</span>
                <span className="ml-2 text-slate/70">{t('c722.sheet.counts', { chapters: l.chapters.length, topics: linesOf(l.chapters).length, classes: l.classes.map((c) => c.name).join(', ') })}</span>
              </summary>
              <ol className="list-decimal space-y-1 pb-3 pl-5">
                {l.chapters.map((c, i) => (
                  <li key={i}>
                    <span className="font-medium">{c.title}</span>
                    {c.topics.length > 0 && <span className="text-slate/70">{`: ${c.topics.join('; ')}`}</span>}
                  </li>
                ))}
              </ol>
            </details>
          </li>
        ))}
      </ul>
      {problems.length > 0 && (
        <div data-syllabus-problems className="flex flex-col gap-1 rounded-md border border-amber/40 bg-amber/10 p-3">
          <p className="font-semibold text-amber-text">{t('c722.sheet.left')}</p>
          <ul className="flex flex-col gap-1">
            {problems.slice(0, PROBLEMS_SHOWN).map((p, i) => (
              <li key={i}>{`${where(p)}${t(`c722.row.${p.code}` as MessageKey, { value: p.value })}`}</li>
            ))}
          </ul>
          {problems.length > PROBLEMS_SHOWN && <p>{tCount('c722.sheet.more', problems.length - PROBLEMS_SHOWN)}</p>}
        </div>
      )}
    </div>
  );
}
