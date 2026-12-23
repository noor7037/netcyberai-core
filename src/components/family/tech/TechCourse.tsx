'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AREAS } from '@/lib/family/tech/areas';
import { CLASSES, type CourseView, type LessonCard } from '@/lib/family/tech/course';
import { childPath, named } from '@/lib/family/tech/personal';
import { pick, type TechLang } from '@/lib/family/tech/text';
import type { TechProgress } from '@/lib/family/tech/types';
import { classWord, tw } from '@/lib/family/tech/words';
import { AREA_TINT, AreaArt, StartArt } from './AreaArt';
import { LessonRows, lessonHref, Progress, TechHeader, useProgress } from './CourseParts';

// One child's course (C555, rebuilt C661). Top to bottom: this class's big question, one lesson to do now, the starter
// pack for a child new to computers, and the topics. The full class list, the badges and the other classes stay folded.
// `own` is the child's class (or the one the parent chose); looking at another class never changes it.
export function TechCourse({ view, own, progress, initialLang, childId, name, parentChose = false }: { view: CourseView; own: number; progress: TechProgress; initialLang: TechLang; childId: string; name: string; parentChose?: boolean }) {
  const [lang, setLang] = useState<TechLang>(initialLang);
  const state = useProgress(progress, childId);
  const path = useMemo(() => childPath(view, state), [view, state]);
  const passed = (key: string) => !!state.done[key];
  const away = view.classLevel !== own;
  const trail = away ? { view: view.classLevel } : {};
  const now = path.next ?? path.stretch;
  const starterDone = view.starter.filter((lesson) => passed(lesson.key)).length;
  const starterNext = view.starter.find((lesson) => !passed(lesson.key)) ?? null;
  // Offered until it is finished, and not to a child who is plainly past it.
  const showStarter = starterNext != null && !away && view.starter.length >= 3 && (starterDone > 0 || Object.keys(state.done).length < 5);
  const oneArea = view.areas.length === 1;
  const won = view.badges.filter((badge) => state.badges.includes(badge.id)).length;
  const say = (lesson: LessonCard) => (lesson.question ? named(pick(lang, lesson.question), name) : '');

  return (
    <div className="tl" lang={lang === 'hi' ? 'hi' : 'en'}>
      <TechHeader back="/family/study" backLabel={tw(lang, 'study')} kicker={`${tw(lang, 'course')} · ${classWord(lang, view.classLevel)}`} title={pick(lang, view.theme) || tw(lang, 'course')} lang={lang} onLang={setLang} />
      <main className="tl-wrap tl-main" data-path-for={view.classLevel}>
        {away && (
          <p className="tl-note">
            {tw(lang, 'exploring')}{' '}
            <Link className="tl-chip tl-press" href={`/family/tech?lang=${lang}`}>{tw(lang, 'backToMine')}</Link>
          </p>
        )}
        {now ? (
          <section className="tl-hero" style={{ background: AREA_TINT[now.lesson.area] }} data-path={now.why}>
            <AreaArt area={now.lesson.area} className="tl-hero-art" />
            <div className="tl-hero-copy">
              <p className="tl-hero-why">{tw(lang, now.why === 'stretch' ? 'whyStretch' : now.why === 'continue' ? 'whyContinue' : 'upNext')}</p>
              <h2>{pick(lang, now.lesson.title)}</h2>
              {say(now.lesson) && <p className="tl-hero-q">{say(now.lesson)}</p>}
              <Link className="tl-btn tl-btn-go tl-press" href={lessonHref(now.lesson.key, lang, trail)} data-start-lesson>{`${tw(lang, 'startLesson')} · ${tw(lang, 'minutes', { n: now.lesson.minutes })}`}</Link>
            </div>
          </section>
        ) : (
          <p className="tl-note">{tw(lang, 'allDone')}</p>
        )}
        <Progress lang={lang} done={path.done} total={path.total} />
        {path.revise.length > 0 && (
          <section className="tl-block">
            <h2>{tw(lang, 'revise')}</h2>
            <LessonRows lessons={path.revise.map((item) => item.lesson)} lang={lang} name={name} progress={state} trail={trail} art />
          </section>
        )}
        {showStarter && starterNext && (
          <Link className="tl-starter tl-press" href={lessonHref(starterNext.key, lang, { via: 'start' })} data-starter>
            <StartArt className="tl-starter-art" />
            <span className="tl-lesson-copy">
              <b>{tw(lang, 'starterTitle')}</b>
              <span>{tw(lang, 'starterLine', { n: view.starter.length, d: starterDone })}</span>
            </span>
            <svg className="tl-row-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
        )}
        {!oneArea && (
          <section className="tl-block" data-topics>
            <h2>{tw(lang, 'topics')}</h2>
            <div className="tl-topics">
              {view.areas.map((item) => {
                const area = AREAS.find((row) => row.id === item.id)!;
                return (
                  <Link key={item.id} className="tl-topic tl-press" style={{ background: AREA_TINT[item.id] }} href={`/family/tech/area/${item.id}?lang=${lang}${away ? `&view=${view.classLevel}` : ''}`} data-topic={item.id}>
                    <AreaArt area={item.id} />
                    <b>{pick(lang, area.name)}</b>
                    <span>{item.from == null ? tw(lang, 'countOf', { d: item.keys.filter(passed).length, t: item.keys.length }) : tw(lang, 'fromClass', { c: classWord(lang, item.from) })}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        <div className="tl-folds">
          <details open={oneArea} data-class-plan>
            <summary>{tw(lang, 'wholeClass', { c: classWord(lang, view.classLevel) })}</summary>
            {view.goal && !oneArea && <p className="tl-goal"><b>{`${tw(lang, 'byTheEnd')}: `}</b>{pick(lang, view.goal)}</p>}
            <LessonRows lessons={view.lessons} lang={lang} name={name} progress={state} trail={trail} />
            {view.project && !oneArea && (
              <div className="tl-project">
                <p className="tl-pill">{tw(lang, 'project')}</p>
                <p>{pick(lang, view.project.text)}</p>
                {view.project.key && <Link className="tl-btn tl-btn-soft tl-press" href={lessonHref(view.project.key, lang, trail)}>{tw(lang, 'projectOpen')}</Link>}
              </div>
            )}
          </details>
          <details>
            <summary>{tw(lang, 'badgesWon', { n: won })}</summary>
            <div className="tl-badges">
              {view.badges.map((badge) => (
                <div key={badge.id} className={`tl-badge${state.badges.includes(badge.id) ? '' : ' locked'}`}>
                  <span className="tl-badge-disc" aria-hidden="true">{badge.emoji}</span>
                  <span>{pick(lang, badge.name)}</span>
                </div>
              ))}
            </div>
          </details>
          <details>
            <summary>{tw(lang, 'otherClass')}</summary>
            <nav className="tl-chips" aria-label={tw(lang, 'otherClass')}>
              {CLASSES.map((item) => (
                <Link key={item} className="tl-chip tl-press" aria-current={item === view.classLevel ? 'page' : undefined} href={item === own ? `/family/tech?lang=${lang}` : `/family/tech?view=${item}&lang=${lang}`}>{classWord(lang, item)}</Link>
              ))}
            </nav>
          </details>
        </div>
        {parentChose && <p className="tl-quiet" data-parent-chose>{tw(lang, 'parentChose')}</p>}
      </main>
    </div>
  );
}
