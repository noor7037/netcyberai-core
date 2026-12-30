'use client';

import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';
import type { ClassChoice, GroupHead } from '@/lib/improvement/groups';
import { GroupPanel } from './GroupPanel';
import { MakeGroup } from './MakeGroup';

// Improvement groups (C668): the list, one group, or the form to make one. Every number comes from the server.

type Data = { today: string; groups: GroupHead[]; mayMake: boolean; classes: ClassChoice[] };
export const CARD = 'flex flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate';
export const PRIMARY = 'min-h-[48px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
export const QUIET = 'min-h-[48px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
export const dayWords = (iso: string, lang: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const subjectKey = (s: string) => `fam.subject.${s}` as MessageKey;

export function ImprovementView() {
  const { t, lang } = useT();
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null); // a group's id, or 'new'

  const load = useCallback(async () => {
    const res = await fetch('/api/app/exams/improvement', { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return setFailed(true);
    setData((await res.json()) as Data);
    setFailed(false);
  }, []);
  useEffect(() => void load(), [load]);

  if (failed) return <p role="alert" lang={lang} className={CARD}>{t('imp.failed')}</p>;
  if (!data) return <p role="status" lang={lang} className="text-sm text-slate/70">{t('imp.loading')}</p>;

  const back = () => {
    setOpen(null);
    void load();
  };
  if (open === 'new')
    return (
      <MakeGroup
        classes={data.classes}
        today={data.today}
        onBack={back}
        onMade={(id) => {
          toast.show(t('imp.made'), 'success');
          setOpen(id);
        }}
      />
    );
  if (open) return <GroupPanel groupId={open} onBack={back} />;

  return (
    <section lang={lang} className="flex flex-col gap-4">
      {data.mayMake && (
        <button type="button" data-imp-new className={`${PRIMARY} self-start`} onClick={() => setOpen('new')}>
          {t('imp.new')}
        </button>
      )}
      {data.groups.length === 0 && (
        <div data-imp-empty className={CARD}>
          <h2 className="text-base font-bold">{t('imp.empty.title')}</h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            <li>{t('imp.how.1')}</li>
            <li>{t('imp.how.2')}</li>
            <li>{t('imp.how.3')}</li>
          </ol>
          {!data.mayMake && <p>{t('imp.empty.teacher')}</p>}
        </div>
      )}
      <ul className="grid items-start gap-3 xl:grid-cols-2">
        {data.groups.map((g) => (
          <li key={g.groupId} data-imp-group className={CARD}>
            <h2 className="text-base font-bold">{`${g.className} · ${t(subjectKey(g.subject))}`}</h2>
            <p>{t(g.stopped ? 'imp.stopped' : 'imp.dates', { from: dayWords(g.startsOn, lang), to: dayWords(g.endsOn, lang) })}</p>
            <Result g={g} />
            <button type="button" className={`${QUIET} self-start`} onClick={() => setOpen(g.groupId)}>
              {t('imp.open')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// What the group shows so far, in words: no result is claimed before the answers are closed for good.
export function Result({ g }: { g: GroupHead }) {
  const { t, lang } = useT();
  const r = g.result;
  const agreed = !g.final && !g.stopped && <p data-imp-minimum>{t('imp.minimum', { target: g.targetPoints, min: g.minChildren, all: r.children })}</p>;
  if (r.points === null)
    return (
      <>
        <p>{t(g.final ? 'imp.met.none' : 'imp.progress', { start: g.startIn, end: g.endIn, all: r.children })}</p>
        {agreed}
      </>
    );
  const verdict = g.stopped ? 'imp.met.stopped' : !g.final ? 'imp.met.wait' : !r.enough ? 'imp.met.few' : r.met ? 'imp.met.yes' : 'imp.met.no';
  return (
    <div data-imp-result className="flex flex-col gap-1 rounded-md bg-off-white px-3 py-2">
      <p className="text-base font-bold">{t('imp.result', { before: r.startPercent ?? 0, after: r.endPercent ?? 0 })}</p>
      <p>{t('imp.result.children', { both: r.both, all: r.children, rose: r.rose, same: r.same, fell: r.fell })}</p>
      <p className="font-semibold">{t(verdict, { points: r.points, target: g.targetPoints, both: r.both, min: g.minChildren, day: dayWords(g.closesOn, lang) })}</p>
      {agreed}
      {g.missed.length > 0 && <p data-imp-missed>{t('imp.missed', { names: g.missed.join(', ') })}</p>}
    </div>
  );
}
