'use client';

import { useState } from 'react';
import { areaById } from '@/lib/family/tech/areas';
import type { AreaView } from '@/lib/family/tech/course';
import { pick, type TechLang } from '@/lib/family/tech/text';
import type { TechProgress } from '@/lib/family/tech/types';
import { classWord, tw } from '@/lib/family/tech/words';
import { AREA_TINT, AreaArt } from './AreaArt';
import { LessonRows, Progress, TechHeader, useProgress } from './CourseParts';

// One topic for one child (C660): what it is, this class's lessons in order, the labs to play, and, folded, what comes
// after and the basics from earlier classes.
export function TechArea({ view, own, progress, initialLang, childId, name }: { view: AreaView; own: number; progress: TechProgress; initialLang: TechLang; childId: string; name: string }) {
  const [lang, setLang] = useState<TechLang>(initialLang);
  const state = useProgress(progress, childId);
  const area = areaById(view.area)!;
  const away = view.classLevel !== own;
  const trail = { via: view.area, view: away ? view.classLevel : null };
  const mine = classWord(lang, view.classLevel);
  return (
    <div className="tl" lang={lang === 'hi' ? 'hi' : 'en'}>
      <TechHeader back={`/family/tech?lang=${lang}${away ? `&view=${view.classLevel}` : ''}`} backLabel={tw(lang, 'course')} kicker={mine} title={pick(lang, area.name)} lang={lang} onLang={setLang} />
      <main className="tl-wrap tl-main" data-area={view.area}>
        <section className="tl-hero tl-hero-area" style={{ background: AREA_TINT[view.area] }}>
          <AreaArt area={view.area} className="tl-hero-art" />
          <div className="tl-hero-copy">
            <p className="tl-hero-line">{pick(lang, area.line)}</p>
            <Progress lang={lang} done={view.lessons.filter((lesson) => state.done[lesson.key]).length} total={view.lessons.length} />
          </div>
        </section>
        <section className="tl-block">
          <h2>{tw(lang, 'areaLessons', { c: view.from == null ? mine : classWord(lang, view.from) })}</h2>
          {view.from != null && <p className="tl-quiet">{tw(lang, 'fromNote', { c: mine, f: classWord(lang, view.from) })}</p>}
          <LessonRows lessons={view.lessons} lang={lang} name={name} progress={state} trail={trail} />
        </section>
        {view.labs.length > 0 && (
          <section className="tl-block" data-area-labs>
            <h2>{tw(lang, 'areaLabs')}</h2>
            <div className="tl-lab-grid">
              {view.labs.map((lab) => (
                <a key={lab.id} className="tl-lab-card tl-press" href={`/family/tech/labs/${lab.level}/${lab.id}.html?lang=${lang}&embed=1`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
                  <b>{pick(lang, lab.name)}</b>
                </a>
              ))}
            </div>
          </section>
        )}
        {(view.ahead.length > 0 || view.basics.length > 0) && (
          <div className="tl-folds">
            {view.basics.length > 0 && (
              <details>
                <summary>{tw(lang, 'basics')}</summary>
                <LessonRows lessons={view.basics} lang={lang} name={name} progress={state} trail={trail} />
              </details>
            )}
            {view.ahead.length > 0 && view.aheadClass != null && (
              <details>
                <summary>{tw(lang, 'further', { c: classWord(lang, view.aheadClass) })}</summary>
                <LessonRows lessons={view.ahead} lang={lang} name={name} progress={state} trail={trail} />
              </details>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
