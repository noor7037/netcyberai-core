'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { SubPageHeader } from '@/components/family/SubPageHeader';
import type { LessonCard } from '@/lib/family/tech/course';
import { mergeProgress, readLocalProgress } from '@/lib/family/tech/local-progress';
import { named } from '@/lib/family/tech/personal';
import { pick, TECH_LANGS, type TechLang } from '@/lib/family/tech/text';
import type { TechProgress } from '@/lib/family/tech/types';
import { tw } from '@/lib/family/tech/words';
import { AREA_TINT, AreaArt } from './AreaArt';

// The pieces the course page and a topic page share (C661).

// Saved progress, and this phone's own copy for this child until it is saved.
export function useProgress(progress: TechProgress, childId: string): TechProgress {
  const [local, setLocal] = useState<TechProgress | null>(null);
  useEffect(() => setLocal(readLocalProgress(childId)), [childId]);
  return useMemo(() => mergeProgress(progress, local), [progress, local]);
}

export function TechHeader({ back, backLabel, kicker, title, lang, onLang }: { back: string; backLabel: string; kicker: string; title: string; lang: TechLang; onLang: (lang: TechLang) => void }) {
  return (
    <SubPageHeader
      back={back}
      backLabel={backLabel}
      kicker={kicker}
      title={title}
      wide
      aside={
        <div className="tl-seg tl-seg-sm" role="group" aria-label={tw(lang, 'language')}>
          {TECH_LANGS.map((item) => (
            <button key={item.id} type="button" aria-pressed={lang === item.id} lang={item.id === 'hi' ? 'hi' : undefined} onClick={() => onLang(item.id)}>{item.label}</button>
          ))}
        </div>
      }
    />
  );
}

export function lessonHref(key: string, lang: TechLang, trail: Record<string, string | number | null | undefined> = {}): string {
  const query = new URLSearchParams({ lang });
  for (const [name, value] of Object.entries(trail)) if (value != null && value !== '') query.set(name, String(value));
  return `/family/tech/lesson/${key}?${query.toString()}`;
}

// How far along a list is: the bar and the count in words.
export function Progress({ lang, done, total }: { lang: TechLang; done: number; total: number }) {
  return (
    <div className="tl-progress">
      <span className="tl-progress-bar" aria-hidden="true"><i style={{ transform: `scaleX(${total ? done / total : 0})` }} /></span>
      <span className="tl-progress-text">{tw(lang, 'passedOf', { d: done, t: total })}</span>
    </div>
  );
}

// Lessons in teaching order: what each one is called and the question it answers.
export function LessonRows({ lessons, lang, name, progress, trail, art = false }: { lessons: readonly LessonCard[]; lang: TechLang; name: string; progress: TechProgress; trail?: Record<string, string | number | null | undefined>; art?: boolean }) {
  return (
    <ol className="tl-rows">
      {lessons.map((lesson, index) => {
        const done = progress.done[lesson.key];
        return (
          <li key={lesson.key}>
            <Link className={`tl-row tl-press${done ? ' done' : ''}`} href={lessonHref(lesson.key, lang, trail)} data-lesson={lesson.key}>
              {art ? <span className="tl-row-art" style={{ background: AREA_TINT[lesson.area] }}><AreaArt area={lesson.area} /></span> : <span className="tl-num" aria-hidden="true">{index + 1}</span>}
              <span className="tl-lesson-copy">
                <span className="tl-lt">{pick(lang, lesson.title)}</span>
                {lesson.question && <span className="tl-ls">{named(pick(lang, lesson.question), name)}</span>}
                {done && <span className="tl-row-stars" role="img" aria-label={tw(lang, 'starsLabel', { n: done.stars })}>{`${'★'.repeat(done.stars)}${'☆'.repeat(Math.max(0, 3 - done.stars))}`}</span>}
              </span>
              <svg className="tl-row-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
