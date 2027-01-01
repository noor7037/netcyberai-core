'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useT } from '@/components/app-shell/LangContext';
import { dayWords } from '@/components/exams/exam-format';
import { PRIMARY, SECTION, TAP } from '@/components/exams/SchemeParts';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Icon } from '@/components/visual/Icons';
import { PAPER_NAME_MAX, type CheckPaper, type CheckPlace, type CheckScreen } from '@/lib/contracts/check-copies';
import type { SaveSetupInput } from '@/lib/contracts/marking';
import { tCount, type MessageKey } from '@/lib/i18n';
import { CheckSteps } from './CheckSteps';
import { PaperQuestions } from './PaperQuestions';
import { ask, scanHref, scriptsHref } from './parts';
import { refusedNote } from './question-words';

// "Check copies" (C684), its first two steps on one page: pick the class and subject, photograph the question paper.
// Saving the questions makes the class test behind the scenes and opens the copies. A paper the office already made
// for that class and subject is offered by its name, so the marks go where the office expects them.

const WHY: Record<'no_limit' | 'switched_off' | 'no_provider', MessageKey> = { no_limit: 'mk.ai.no_limit', no_provider: 'mk.ai.no_provider', switched_off: 'mk.ai.switched_off' };
const TILE = 'flex min-h-[56px] min-w-0 items-center justify-between gap-3 rounded-lg border border-slate/15 bg-white px-4 py-2 text-left hover:border-sapphire focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal';
const placeKey = (p: Pick<CheckPlace, 'classId' | 'subjectId'>) => `${p.classId}:${p.subjectId}`;

export function CheckCopiesView() {
  const { t, lang } = useT();
  const router = useRouter();
  const [data, setData] = useState<CheckScreen | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false); // "a new class test", although papers wait
  const [name, setName] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');

  // One id for one test, sent with every try at saving it: a save whose answer was lost is not made twice.
  const attempt = useRef({ place: '', id: '' });

  const load = useCallback(async () => {
    setFailed(false);
    const r = await ask('GET', '/api/app/marking/check');
    if (r.ok) setData(r.body as unknown as CheckScreen);
    else setFailed(true);
  }, []);
  useEffect(() => void load(), [load]);

  const own = useMemo(() => data?.places.filter((p) => p.own) ?? [], [data]);
  const classes = useMemo(() => [...new Map((data?.places ?? []).map((p) => [p.classId, p.className])).entries()], [data]);
  const begun = useMemo(
    () =>
      (data?.places ?? [])
        .flatMap((p) => p.papers.map((paper) => ({ place: p, paper })))
        .filter(({ paper }) => paper.questions > 0)
        .sort((a, b) => (b.paper.date ?? '').localeCompare(a.paper.date ?? ''))
        .slice(0, 5),
    [data]
  );
  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-off-white px-3 py-2 text-sm text-slate">
        <p>{t('chk.failed')}</p>
        <button type="button" className={TAP} onClick={() => void load()}>{t('chk.photo.again')}</button>
      </div>
    );
  }
  if (!data) return null;

  const place = data.places.find((p) => placeKey(p) === picked) ?? (data.places.length === 1 ? data.places[0] : null);
  const count = (p: CheckPaper): string =>
    p.ready + p.needs > 0 ? t('chk.count.look', { ready: p.ready, needs: p.needs }) : p.copies > 0 ? tCount(lang, 'chk.count.copies', p.copies) : p.questions > 0 ? t('chk.count.noCopies') : t('chk.count.noQuestions');
  const choose = (p: Pick<CheckPlace, 'classId' | 'subjectId'>) => {
    setPicked(placeKey(p));
    setFresh(false);
  };
  const save = async (body: SaveSetupInput) => {
    if (!place) return null;
    if (attempt.current.place !== placeKey(place)) attempt.current = { place: placeKey(place), id: crypto.randomUUID() };
    const r = await ask('POST', '/api/app/marking/check', { action: 'start', paperId: attempt.current.id, classId: place.classId, subjectId: place.subjectId, name, ...body });
    const paperId = typeof r.body?.paperId === 'string' ? r.body.paperId : null;
    if (!r.ok || !paperId) return refusedNote(t, r);
    // A phone goes to the camera; a computer to the screen where files are chosen.
    router.push(window.matchMedia('(pointer: coarse)').matches ? scanHref(paperId) : scriptsHref(paperId));
    return null;
  };

  const paperLink = (p: CheckPaper, title: string) => (
    <a href={scriptsHref(p.paperId)} data-check-paper={p.paperId} className={TILE}>
      <span className="min-w-0">
        <span className="block font-bold">{title}</span>
        <span className="block text-slate/70">{count(p)}{p.date ? ` · ${dayWords(p.date, lang)}` : ''}</span>
      </span>
      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate/70" aria-hidden="true" />
    </a>
  );
  const choosing = place !== null && place.papers.length > 0 && !fresh;

  return (
    <div lang={lang} data-check-copies={place ? (choosing ? 'which' : 'paper') : 'class'} className="flex flex-col gap-4 text-sm text-slate lg:max-w-3xl">
      <CheckSteps step={place && !choosing ? 'paper' : 'class'} />
      {!data.ai.on && data.ai.why && (
        <p data-ai-off={data.ai.why} role="status" className="flex items-start gap-2 rounded-md border border-amber/40 bg-amber/10 px-3 py-2 font-semibold text-amber-text">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t(WHY[data.ai.why])}</span>
        </p>
      )}

      {!data.places.length && <p data-check-none className="rounded-md bg-off-white px-3 py-2">{t('chk.none')}</p>}

      {!place && data.places.length > 0 && (
        <>
          {begun.length > 0 && (
            <section data-check-begun aria-labelledby="chk-begun" className="flex flex-col gap-2">
              <h2 id="chk-begun" className="text-base font-bold">{t('chk.begun')}</h2>
              <ul className="flex flex-col gap-2">
                {begun.map(({ place: p, paper }) => (
                  <li key={paper.paperId}>{paperLink(paper, paper.classTest ? paper.examName : `${p.className} ${p.subjectName} · ${paper.examName}`)}</li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="chk-pick" className="flex flex-col gap-2">
            <h2 id="chk-pick" className="text-base font-bold">{t(begun.length ? 'chk.pick.new' : 'chk.pick.title')}</h2>
            {own.length > 0 && (
              <ul data-check-places className="grid gap-2 sm:grid-cols-2">
                {own.map((p) => (
                  <li key={placeKey(p)}>
                    <button type="button" data-check-place={placeKey(p)} className={`${TILE} w-full`} onClick={() => choose(p)}>
                      <span className="min-w-0"><span className="block text-base font-bold">{p.className}</span><span className="block">{p.subjectName}</span></span>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate/70" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {data.places.length > own.length && (
              <details data-check-other open={own.length === 0} className="group rounded-lg border border-slate/10 bg-white px-4 py-1">
                <summary className={`min-h-[44px] cursor-pointer items-center justify-between gap-2 font-semibold ${own.length ? 'flex' : 'hidden'}`}>
                  {t('chk.pick.other')}
                  <Icon name="chevronDown" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <div className="grid items-end gap-3 py-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Select id="chk-class" label={t('chk.pick.class')} value={classId} onChange={(e) => { setClassId(e.target.value); setSubjectId(''); }}>
                    <option value="">{t('chk.pick.choose')}</option>
                    {classes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </Select>
                  <Select id="chk-subject" label={t('chk.pick.subject')} value={subjectId} disabled={!classId} onChange={(e) => setSubjectId(e.target.value)}>
                    <option value="">{t('chk.pick.choose')}</option>
                    {data.places.filter((p) => p.classId === classId).map((p) => <option key={p.subjectId} value={p.subjectId}>{p.subjectName}</option>)}
                  </Select>
                  <button type="button" data-check-go className={PRIMARY} disabled={!classId || !subjectId} onClick={() => choose({ classId, subjectId })}>{t('chk.pick.go')}</button>
                </div>
              </details>
            )}
          </section>
        </>
      )}

      {place && (
        <section className={SECTION} aria-labelledby="chk-place">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="chk-place" className="min-w-0 text-base font-bold">{place.className} · {place.subjectName}</h2>
            {data.places.length > 1 && <button type="button" data-check-change className={TAP} onClick={() => setPicked(null)}>{t('chk.change')}</button>}
          </div>
          {choosing ? (
            <div data-check-which className="flex flex-col gap-2">
              <p className="font-semibold">{t('chk.which')}</p>
              {place.papers.map((p) => <div key={p.paperId}>{paperLink(p, p.examName)}</div>)}
              <button type="button" data-check-new className={`${TILE} w-full`} onClick={() => setFresh(true)}>
                <span className="font-bold">{t('chk.new')}</span>
                <Icon name="plus" className="h-5 w-5 shrink-0 text-slate/70" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <PaperQuestions key={placeKey(place)} part={data.part.key} max={null} canRead={data.ai.on} saveLabel={t('chk.save')} onSave={save}>
              <Input id="chk-name" label={t('chk.name')} floating={false} maxLength={PAPER_NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} helperText={t('chk.nameHow')} />
            </PaperQuestions>
          )}
        </section>
      )}
    </div>
  );
}
