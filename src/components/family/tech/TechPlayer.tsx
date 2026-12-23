'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { speak } from '@/components/family/english/speech';
import { rememberLab, rememberPass } from '@/lib/family/tech/local-progress';
import { pick, TECH_LANGS, voiceLang, type TechLang } from '@/lib/family/tech/text';
import type { FinishResult, StrandInfo, TechLesson, TechQuestion } from '@/lib/family/tech/types';
import { classWord, tw } from '@/lib/family/tech/words';
import { named, rightLine, toPlayLine, type TechPersonal } from '@/lib/family/tech/personal';
import { AROUND_BLOCK, cardsAfterSteps, INTRO_BLOCK, WRAP_BLOCK, type GuideSegment } from '@/lib/family/tech/blocks';
import type { VoiceMode } from '@/components/family/voice/lineVoice';
import { stopLine } from '@/components/family/voice/lineVoice';
import { SeeVisual } from './SeeVisual';
import { readLines } from './read-lines';
import { useGuide } from './useGuide';
import { handOffScroll } from './scroll-handoff';

// One lesson on ONE page (C558, the founder's ask): no tabs. Top to bottom: the lesson's own opening and a prediction,
// then each idea explained first and its picture right after it (the beats light the part being explained), the deeper
// Understand cards placed beside the pictures they build on, the lab open inside the page, the words, the summary, the
// teach-back and the practice questions. One "Listen to the whole lesson" reads the page in that order (Guided Teacher
// Mode): the page follows the voice, the part being read is marked, and a tap on any part moves the reading there.

// C560: a fresh order each time the lesson opens (the old fixed formula left 7 choices in their written order), never the
// written order itself when there is more than one choice. `seed` is 0 on the server and on the first paint.
export function shuffled(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  if (count < 2) return order;
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = count - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((value, index) => value === index)) order.push(order.shift()!);
  return order;
}

function matchColumns(question: TechQuestion): { lefts: unknown[]; rights: unknown[] } | null {
  const options = question.options;
  if (options && !Array.isArray(options) && typeof options === 'object' && Array.isArray((options as { left?: unknown }).left)) {
    const row = options as { left: unknown[]; right?: unknown[] };
    return { lefts: row.left, rights: row.right ?? [] };
  }
  return null;
}

function Burst() {
  const bits = Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * Math.PI * 2;
    return { id: index, dx: Math.cos(angle) * (70 + (index % 4) * 28), dy: Math.sin(angle) * (60 + (index % 3) * 26), colour: ['#FFD23F', '#02CFF9', '#FF7A1A', '#8B3DFF', '#22C55E', '#FF6B57'][index % 6] };
  });
  return (
    <div className="tl-burst" aria-hidden="true">
      {bits.map((bit) => <span key={bit.id} style={{ background: bit.colour, ['--dx' as string]: `${bit.dx}px`, ['--dy' as string]: `${bit.dy}px` }} />)}
    </div>
  );
}

// One lesson, for one child (C555): `personal` carries the child's first name and where this lesson sits in their path;
// the lesson file stays the same copy for every child. The pictures (`art`, `places`) are drawn on the server, so a slow
// phone never downloads the code for all of them (C660).

export function TechPlayer({ lesson, strand, tint, art, places, forClass, nextKey, trail = '', backHref, initialLang, voice, labLevel, childId, personal, passPercent }: { lesson: TechLesson; strand?: StrandInfo; tint: string; art: ReactNode; places: { village: ReactNode; city: ReactNode } | null; forClass: number; nextKey: string | null; trail?: string; backHref: string; initialLang: TechLang; voice: VoiceMode; words?: unknown; labLevel: string | null; childId: string; personal: TechPersonal; passPercent: number }) {
  const [lang, setLang] = useState<TechLang>(initialLang);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [results, setResults] = useState<Record<string, { right: boolean; explain: string; mark: unknown }>>({});
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [finished, setFinished] = useState<FinishResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [burst, setBurst] = useState(0);
  // The part lit in each See step's picture (by step), the prediction, teach-back, captions and the block being read.
  const [beats, setBeats] = useState<Record<number, number | null>>({});
  const [predicted, setPredicted] = useState<number | null>(null);
  const [predictShown, setPredictShown] = useState<{ answer: number; explain: string } | null>(null);
  const [teachText, setTeachText] = useState('');
  const [teachChecked, setTeachChecked] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [reading, setReading] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // C560: a swipe on the lab moves the page once the lab has nothing left to scroll (./scroll-handoff.ts).
  const handoff = useRef<(() => void) | null>(null);
  const chainScroll = (event: React.SyntheticEvent<HTMLIFrameElement>) => {
    handoff.current?.();
    handoff.current = null;
    try {
      const inner = event.currentTarget.contentWindow;
      if (inner?.document) handoff.current = handOffScroll(inner, window, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      // A lab on another origin keeps the browser's own behaviour.
    }
  };
  useEffect(() => () => handoff.current?.(), []);
  const questions = lesson.try?.questions ?? [];
  const level = lesson.level === 1 || lesson.level === 2 || lesson.level === 3 ? lesson.level : 2;
  const say = (value: unknown) => named(pick(lang, value), personal.name);
  const rightSoFar = (id: string) => Object.entries(results).filter(([key, row]) => row.right && key !== id).length;
  const lines = useMemo(() => readLines(lesson, lang, personal), [lesson, lang, personal]);
  const textOf = (blockId: string) => (lines.get(blockId) ?? []).map((line) => line.text);
  const after = useMemo(() => cardsAfterSteps(lesson), [lesson]);
  const steps = lesson.see ?? [];
  // C660: a Class 1 or 2 lesson shows the comparison and the example first, and keeps the long reading folded for a
  // grown-up. The voice still reads all of it.
  const young = forClass <= 2;

  useEffect(() => () => stopLine(), []);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const box = frame.current;
      if (!box || event.source !== box.contentWindow || event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      const message = data as Record<string, unknown>;
      if (!(message.type === 'nca-lab-event' || message.type === 'techlab:lab-complete' || message.source === 'nca-techlab' || message.source === 'nca-labs')) return;
      setEvents((current) => current.length >= 40 ? current : [...current, message]);
      const done = (message.source === 'nca-techlab' && (message.type === 'done' || message.type === 'mission:complete')) || (message.source === 'nca-labs' && message.type === 'done') || message.type === 'techlab:lab-complete';
      if (done && lesson.play?.lab) {
        rememberLab(childId, lesson.play.lab);
        void fetch(`/api/family/tech/labs/${lesson.play.lab}/done`, { method: 'POST', credentials: 'same-origin' });
        setToast('🧪 ✓');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [lesson.play?.lab, childId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // The voice reached a block: light the beat's part, mark the block, and bring it into view.
  const showSegment = (segment: GuideSegment) => {
    if (segment.phase === 'see' && !segment.blockId.endsWith(INTRO_BLOCK) && !segment.blockId.endsWith(AROUND_BLOCK)) setBeats((current) => ({ ...current, [segment.step]: segment.beat }));
    setReading(segment.blockId);
    window.setTimeout(() => {
      const target = document.querySelector(`[data-block="${CSS.escape(segment.blockId)}"]`);
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    }, 40);
  };
  const guide = useGuide({ lesson, lang, personal, voice, onSegment: showSegment });
  // A tap on a part of the page while the lesson is being read moves the reading there.
  const readFrom = (blockId: string) => {
    if (!guide.state.on) return;
    const at = guide.segments.findIndex((segment) => segment.blockId === blockId);
    if (at >= 0) guide.playFrom(at);
  };
  const block = (blockId: string, base: string) => ({
    'data-block': blockId,
    className: `${base}${reading === blockId && guide.state.on ? ' tl-reading' : ''}`,
    onClick: () => readFrom(blockId),
  });

  const note = (text: string) => setToast(text);
  // The prediction: the child chooses first, then the server says which was right and why (never marked).
  const predict = async (choice: number) => {
    setPredicted(choice);
    const response = await fetch(`/api/family/tech/lessons/${lesson.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ action: 'predict', choice, lang }) }).catch(() => null);
    const body = response?.ok ? ((await response.json().catch(() => null)) as { answer?: number; explain?: string } | null) : null;
    if (!body || typeof body.answer !== 'number') {
      setPredicted(null);
      note(tw(lang, 'couldNot'));
      return;
    }
    setPredictShown({ answer: body.answer, explain: String(body.explain ?? '') });
  };
  const cheer = () => setBurst((value) => value + 1);

  const check = async (question: TechQuestion) => {
    const given = answers[question.id];
    if (question.type !== 'lab-check' && (given == null || given === '' || (Array.isArray(given) && given.length === 0))) {
      note(tw(lang, 'answerFirst'));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/family/tech/lessons/${lesson.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'check', questionId: question.id, answer: given, events, lang }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) {
        note(tw(lang, 'couldNot'));
        return;
      }
      setResults((current) => ({ ...current, [question.id]: { right: body.right === true, explain: String(body.explain ?? ''), mark: body.mark } }));
      if (body.right === true) cheer();
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/family/tech/lessons/${lesson.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'finish', answers, events, lang }),
      });
      const body = (await response.json().catch(() => null)) as FinishResult | null;
      if (!response.ok || !body) {
        note(tw(lang, 'couldNot'));
        return;
      }
      setFinished(body);
      if (body.passed) {
        cheer();
        if (!body.saved) rememberPass(childId, lesson.id, body.stars, body.total ? Math.round((body.right / body.total) * 100) : 100, body.xp, body.gain, body.badges.map((badge) => badge.id));
      }
    } finally {
      setBusy(false);
    }
  };

  const question = questions[qi];
  const [seed, setSeed] = useState(0);
  useEffect(() => setSeed(Math.floor(Math.random() * 4294967296)), []);
  const orderSeed = useMemo(() => (question?.type === 'order' && Array.isArray(question.options) ? shuffled(question.options.length, seed) : []), [question, seed]);

  useEffect(() => {
    if (!question || answers[question.id] != null) return;
    if (question.type === 'order') setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: orderSeed }));
    if (question.type === 'match') {
      const columns = matchColumns(question);
      if (columns) setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: columns.lefts.map(() => -1) }));
    }
  }, [question, orderSeed, answers]);

  const labConfirmed = (item: TechQuestion) => {
    if (item.type !== 'lab-check' || !item.id) return false;
    return results[item.id]?.right === true;
  };

  const labSrc = lesson.play?.lab && labLevel ? `/family/tech/labs/${labLevel}/${lesson.play.lab}.html?lesson=${encodeURIComponent(`/family/tech/play/${lesson.id}.json`)}&lang=${lang}&embed=1` : null;
  const toLab = () => document.querySelector('[data-lab]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const card = (index: number) => {
    const item = (lesson.understand ?? [])[index];
    if (!item) return null;
    const id = `${lesson.id}.understand.${index + 1}`;
    return (
      <section key={id} data-card={index} {...block(id, 'tl-card tl-pad tl-understand')}>
        <span className="tl-pill">{`💡 ${tw(lang, 'understand')}`}</span>
        <h3>{say(item.heading)}</h3>
        {say(item.body) && !young && <p>{say(item.body)}</p>}
        {say(item.analogy) && <p className="tl-analogy">{say(item.analogy)}</p>}
        {say(item.limit) && <p className="tl-limit"><b>{`${tw(lang, 'limit')} `}</b>{say(item.limit)}</p>}
        {say(item.realExample) && <p className="tl-real">{say(item.realExample)}</p>}
        {say(item.body) && young && (
          <details>
            <summary>{tw(lang, 'readTogether')}</summary>
            <p>{say(item.body)}</p>
          </details>
        )}
        {say(item.advanced) && (
          <details>
            <summary>{tw(lang, 'deeper')}</summary>
            <p>{say(item.advanced)}</p>
          </details>
        )}
      </section>
    );
  };

  return (
    <div className="tl tl-player" lang={lang === 'hi' ? 'hi' : 'en'}>
      <header className="tl-lesson-top" style={{ background: tint }}>
        <div className="tl-wrap tl-player-head">
          <div className="tl-title-row">
            <Link href={backHref} className="tl-iconbtn" aria-label={tw(lang, 'close')}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </Link>
            <div className="tl-seg tl-seg-sm" role="group" aria-label={tw(lang, 'language')}>
              {TECH_LANGS.map((item) => (
                <button key={item.id} type="button" aria-pressed={lang === item.id} onClick={() => { stopLine(); setLang(item.id); }}>{item.label}</button>
              ))}
            </div>
          </div>
          <div className="tl-lesson-title">
            <div>
              <p className="tl-lesson-kicker">{`${classWord(lang, forClass)} · ${tw(lang, 'minutes', { n: lesson.minutes || 8 })}`}</p>
              <h1>{pick(lang, lesson.title)}</h1>
            </div>
            {art}
          </div>
          {!guide.state.on && (
            <button type="button" className="tl-btn tl-btn-go tl-start" data-guide-start onClick={guide.start}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></svg>
              {tw(lang, 'guideStart')}
            </button>
          )}
        </div>
      </header>
      <main className="tl-wrap tl-player-main tl-onepage">
        <section data-intro {...block(`${lesson.id}${INTRO_BLOCK}`, 'tl-card tl-pad tl-intro')}>
          {textOf(`${lesson.id}${INTRO_BLOCK}`).map((line, index) => <p key={index} className={index === 0 ? 'tl-intro-first' : undefined}>{line}</p>)}
        </section>
        {lesson.around && (
          <section data-around {...block(`${lesson.id}${AROUND_BLOCK}`, 'tl-card tl-pad tl-around')}>
            <h2>{tw(lang, 'around')}</h2>
            <div className="tl-places">
              {(['village', 'city'] as const).map((place) => (
                <div key={place} className={`tl-place ${place}`}>
                  {places?.[place]}
                  <p><b>{tw(lang, place === 'village' ? 'inVillage' : 'inCity')}</b>{say(lesson.around?.[place])}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {lesson.predict && (
          <section className="tl-card tl-pad" data-predict>
            <span className="tl-pill">{`🤔 ${tw(lang, 'predictTitle')}`}</span>
            <h3>{say(lesson.predict.prompt)}</h3>
            <div className="tl-predict-opts">
              {lesson.predict.options.map((option, index) => {
                const right = predictShown != null && index === predictShown.answer;
                const wrong = predictShown != null && predicted === index && index !== predictShown.answer;
                return (
                  <button key={index} type="button" className={`tl-opt tl-press${right ? ' right' : wrong ? ' wrong' : ''}`} aria-pressed={predicted === index} disabled={predicted != null} onClick={() => void predict(index)}>
                    <span className="tl-k">{String.fromCharCode(65 + index)}</span>
                    <span>{say(option)}</span>
                  </button>
                );
              })}
            </div>
            {predictShown && (
              <div className={`tl-feedback ${predicted === predictShown.answer ? 'ok' : 'no'}`} role="status">
                <b>{predicted === predictShown.answer ? tw(lang, 'predictRight') : tw(lang, 'predictWrong')}</b> {named(predictShown.explain, personal.name)}
              </div>
            )}
          </section>
        )}
        {(lesson.outcomes ?? []).length > 0 && forClass > 5 && (
          <section className="tl-card tl-pad">
            <h3>{tw(lang, 'outcomes')}</h3>
            <ul className="tl-outcomes">{(lesson.outcomes ?? []).map((outcome, index) => <li key={index}>{say(outcome)}</li>)}</ul>
          </section>
        )}
        {steps.map((step, index) => {
          const id = `${lesson.id}.see.${index + 1}`;
          const lit = beats[index] ?? null;
          return (
            <div key={id} className="tl-stack-gap">
              <section {...block(id, 'tl-card tl-pad tl-idea')}>
                <span className="tl-pill tl-pill-ink">{`${index + 1} / ${steps.length}`}</span>
                {textOf(id).map((line, n) => (n === 0 ? <h3 key={n}>{line}</h3> : <p key={n}>{line}</p>))}
                <SeeVisual
                  spec={String(step.visual || '')}
                  level={level}
                  strand={strand}
                  lang={lang}
                  extras={{
                    caption: say(step.caption),
                    narration: say(step.narration),
                    terms: (lesson.vocab ?? []).map((word) => word.term),
                    diagram: step.diagram,
                    focus: lit != null ? step.beats?.[lit]?.focus : undefined,
                    values: lit != null ? step.beats?.[lit]?.values : undefined,
                    labName: lesson.play?.lab ?? undefined,
                    onLab: labSrc ? toLab : undefined,
                  }}
                />
                {(step.beats ?? []).length > 0 && (
                  <ol className="tl-beats" data-beats>
                    {(step.beats ?? []).map((item, b) => {
                      const beatId = `${id}.b${b + 1}`;
                      return (
                        <li key={beatId} data-block={beatId} className={reading === beatId && guide.state.on ? 'tl-reading' : undefined}>
                          <button type="button" className={`tl-opt tl-press${lit === b ? ' right' : ''}`} aria-pressed={lit === b} onClick={() => { setBeats((current) => ({ ...current, [index]: b })); readFrom(beatId); }}>
                            <span className="tl-k">{b + 1}</span>
                            <span>{say(item.narration)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
              {(after[index] ?? []).map(card)}
            </div>
          );
        })}
        {!steps.length && (lesson.understand ?? []).map((_, index) => card(index))}
        {labSrc && (
          <section className="tl-card tl-pad tl-lab-inline" data-lab>
            <span className="tl-pill tl-pill-lab">{`🧪 ${tw(lang, 'labNow')}`}</span>
            <p className="tl-analogy" data-to-play>{toPlayLine(lesson.id, lang, personal.name)}</p>
            <h3>{say(lesson.play?.goal) || tw(lang, 'play')}</h3>
            <iframe ref={frame} onLoad={chainScroll} className="tl-labframe" title={say(lesson.play?.goal) || tw(lang, 'play')} loading="lazy" sandbox="allow-scripts allow-same-origin allow-forms" allow="fullscreen" src={labSrc} />
            <a className="tl-chip tl-press" href={labSrc.replace('&embed=1', '')} target="_blank" rel="noopener">{tw(lang, 'labFull')}</a>
          </section>
        )}
        {(lesson.vocab ?? []).length > 0 && (
          <section className="tl-card tl-pad">
            <h3>{tw(lang, 'words')}</h3>
            <div className="tl-terms">
              {(lesson.vocab ?? []).map((word) => (
                <button key={word.term} type="button" className="tl-term tl-press" onClick={() => void speak(word.term, voiceLang(lang))}>
                  <b>{word.term}</b>
                  <span>{lang === 'en' ? word.en : lang === 'hi' ? word.hi || word.hinglish : word.hinglish || word.en}</span>
                  {say(word.does) && <span className="tl-vocab-extra">{`${tw(lang, 'does')} ${say(word.does)}`}</span>}
                  {say(word.where) && <span className="tl-vocab-extra">{`${tw(lang, 'where')} ${say(word.where)}`}</span>}
                </button>
              ))}
            </div>
          </section>
        )}
        <section data-summary {...block(`${lesson.id}${WRAP_BLOCK}`, 'tl-card tl-pad tl-wrap-card')}>
          <h3>{tw(lang, 'summary')}</h3>
          {textOf(`${lesson.id}${WRAP_BLOCK}`).map((line, index) => <p key={index}>{line}</p>)}
        </section>
        {lesson.teachBack && (
          <section className="tl-card tl-pad tl-teachback" data-teachback>
            <span className="tl-pill">{`🗣️ ${tw(lang, 'teachBack')}`}</span>
            <h3>{say(lesson.teachBack.prompt)}</h3>
            <p className="tl-quiet">{tw(lang, 'teachBackHow')}</p>
            <textarea value={teachText} onChange={(event) => setTeachText(event.target.value.slice(0, 800))} aria-label={say(lesson.teachBack.prompt)} autoComplete="off" />
            {!teachChecked ? (
              <button type="button" className="tl-btn tl-btn-ink" onClick={() => setTeachChecked(true)}>{tw(lang, 'teachBackCheck')}</button>
            ) : (
              <>
                <p><b>{tw(lang, 'teachBackList')}</b></p>
                <ul className="tl-outcomes">{lesson.teachBack.checklist.map((item, index) => <li key={index}>{say(item)}</li>)}</ul>
              </>
            )}
          </section>
        )}
        {(lesson.sources ?? []).length > 0 && (
          <details className="tl-card tl-pad">
            <summary>{tw(lang, 'sources')}</summary>
            <ul className="tl-outcomes">
              {(lesson.sources ?? []).map((source, index) => (
                <li key={index}>{source.url ? <a href={source.url} rel="noopener noreferrer" target="_blank">{source.title}</a> : source.title}</li>
              ))}
            </ul>
          </details>
        )}
        <h2 className="tl-practice-title" data-practice>{`🎯 ${tw(lang, 'practice')}`}</h2>
        {!finished && question && (
          <QuestionCard
            seed={seed}
            lang={lang}
            question={question}
            index={qi}
            total={questions.length}
            mission={qi === 0 ? say(lesson.try?.mission) : ''}
            name={personal.name}
            praise={rightLine(lesson.id, lang, personal.name, rightSoFar(question.id))}
            answer={answers[question.id]}
            result={results[question.id]}
            confirmed={labConfirmed(question)}
            busy={busy}
            onAnswer={(value) => setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: value }))}
            onCheck={() => void check(question)}
            onNext={() => { if (qi < questions.length - 1) setQi((value) => value + 1); else void finish(); }}
          />
        )}
        {finished && (
          <section className="tl-card tl-pad tl-finish">
            <div className="tl-trophy">{finished.passed ? '🏆' : '🔁'}</div>
            <h2>{finished.passed ? tw(lang, 'done') : tw(lang, 'wrong').replace(/:$/, '')}</h2>
            {finished.passed && personal.name && <p className="tl-analogy">{rightLine(lesson.id, lang, personal.name, 0)}</p>}
            <p>{tw(lang, 'score', { r: finished.right, n: finished.total })}</p>
            {finished.passed ? (
              <>
                <div className="tl-stars" aria-label={tw(lang, 'starsLabel', { n: finished.stars })}>{`${'⭐'.repeat(finished.stars)}${'☆'.repeat(3 - finished.stars)}`}</div>
                <span className="tl-xp">⚡ <b>{tw(lang, 'xpLine', { gain: finished.gain, total: finished.totalXp })}</b></span>
              </>
            ) : <p>{tw(lang, 'pass', { n: passPercent })}</p>}
            {!finished.saved && finished.passed && <p className="tl-quiet">{tw(lang, 'savedLater')}</p>}
            {finished.badges.map((badge) => (
              <div key={badge.id} className="tl-badge"><span className="tl-badge-disc">{badge.emoji}</span><b>{tw(lang, 'newBadge')}</b><span>{badge.name}</span></div>
            ))}
            <div className="tl-finish-actions">
              {!finished.passed && <button type="button" className="tl-btn tl-btn-go" onClick={() => { setFinished(null); setQi(0); setAnswers({}); setResults({}); }}>{tw(lang, 'again')}</button>}
              {finished.passed && nextKey && <Link className="tl-btn tl-btn-go" href={`/family/tech/lesson/${nextKey}?lang=${lang}${trail}`}>{`${tw(lang, 'nextLesson')} →`}</Link>}
              <Link className="tl-btn tl-btn-soft" href={backHref}>{tw(lang, 'toCourse')}</Link>
            </div>
          </section>
        )}
      </main>
      {guide.state.on && (
        <div className="tl-wrap">
          <section className="tl-guide" aria-label={tw(lang, 'guideStart')} data-guide>
            {captions && guide.state.caption && <p className="tl-guide-caption" aria-live="polite">{guide.state.caption}</p>}
            {guide.state.done && <p className="tl-guide-caption">{tw(lang, 'guideDone')}</p>}
            <div className="tl-guide-row">
              <button type="button" onClick={guide.previous} aria-label={tw(lang, 'back')}>⏮</button>
              {guide.state.paused ? (
                <button type="button" onClick={guide.resume} aria-label={tw(lang, 'guideResume')} data-guide-resume>▶</button>
              ) : (
                <button type="button" onClick={guide.pause} aria-label={tw(lang, 'guidePause')} data-guide-pause>⏸</button>
              )}
              <button type="button" onClick={guide.replay} aria-label={tw(lang, 'guideReplay')}>↺</button>
              <button type="button" onClick={guide.next} aria-label={tw(lang, 'next')}>⏭</button>
              <button type="button" aria-pressed={captions} onClick={() => setCaptions((value) => !value)}>{tw(lang, 'captions')}</button>
              {guide.state.done && <button type="button" onClick={() => { guide.stop(); document.querySelector('[data-practice]')?.scrollIntoView({ behavior: 'smooth' }); }}>{`${tw(lang, 'practice')} →`}</button>}
              <button type="button" onClick={guide.stop} data-guide-stop>{tw(lang, 'guideStop')}</button>
              <span className="tl-guide-progress">{`${Math.min(guide.state.index + 1, guide.state.total)} / ${guide.state.total}`}</span>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="tl-toast" role="status">{toast}</div>}
      {burst > 0 && <Burst key={burst} />}
    </div>
  );
}

function QuestionCard({ seed, lang, question, index, total, mission, name, praise, answer, result, confirmed, busy, onAnswer, onCheck, onNext }: {
  seed: number;
  lang: TechLang;
  name: string;
  praise: string | null;
  question: TechQuestion;
  index: number;
  total: number;
  mission: string;
  answer: unknown;
  result?: { right: boolean; explain: string; mark: unknown };
  confirmed: boolean;
  busy: boolean;
  onAnswer: (value: unknown) => void;
  onCheck: () => void;
  onNext: () => void;
}) {
  const checked = !!result;
  const options = Array.isArray(question.options) ? question.options : [];
  const columns = matchColumns(question);
  const perm = columns ? shuffled(columns.rights.length, seed) : [];
  return (
    <>
      {mission && (
        <section className="tl-card tl-pad tl-mission">
          <span className="tl-pill tl-pill-go">{`🎯 ${tw(lang, 'mission')}`}</span>
          <p>{mission}</p>
        </section>
      )}
      <section className="tl-card tl-pad">
        <div className="tl-qhead">
          <span className="tl-pill">{tw(lang, 'qOf', { a: index + 1, b: total })}</span>
          <span aria-hidden="true">{`${'●'.repeat(question.difficulty || 1)}${'○'.repeat(Math.max(0, 3 - (question.difficulty || 1)))}`}</span>
        </div>
        <h3>{named(pick(lang, question.prompt), name)}</h3>
        <div className="tl-options">
          {question.type === 'order' && <p className="tl-quiet">{tw(lang, 'orderHint')}</p>}
          {question.type === 'multi' && <p className="tl-quiet">{tw(lang, 'pick')}</p>}
          {question.type === 'order' && Array.isArray(answer) && (answer as number[]).map((optionIndex, position) => (
            <div key={`${optionIndex}-${position}`} className="tl-order">
              <span className="tl-k">{position + 1}</span>
              <span>{pick(lang, options[optionIndex])}</span>
              {!checked && (
                <>
                  <button type="button" aria-label={tw(lang, 'up')} disabled={position === 0} onClick={() => { const next = (answer as number[]).slice(); [next[position - 1], next[position]] = [next[position], next[position - 1]]; onAnswer(next); }}>↑</button>
                  <button type="button" aria-label={tw(lang, 'down')} disabled={position === (answer as number[]).length - 1} onClick={() => { const next = (answer as number[]).slice(); [next[position + 1], next[position]] = [next[position], next[position + 1]]; onAnswer(next); }}>↓</button>
                </>
              )}
            </div>
          ))}
          {question.type === 'short' && (
            <input className="tl-input" value={typeof answer === 'string' ? answer : ''} placeholder={tw(lang, 'typeHere')} disabled={checked} autoComplete="off" onChange={(event) => onAnswer(event.target.value)} />
          )}
          {question.type === 'lab-check' && <p className={`tl-opt${confirmed || result?.right ? ' right' : ''}`}>{`🧪 ${confirmed || result?.right ? tw(lang, 'labConfirmed') : tw(lang, 'labWait')}`}</p>}
          {question.type === 'match' && columns && columns.lefts.map((left, leftIndex) => {
            const chosen = Array.isArray(answer) ? Number(answer[leftIndex]) : -1;
            const mark = Array.isArray(result?.mark) ? Number(result?.mark[leftIndex]) : null;
            const tone = checked && mark != null ? (chosen === mark ? ' right' : ' wrong') : '';
            return (
              <div key={leftIndex} className={`tl-order${tone}`}>
                <span>{pick(lang, left)}</span>
                <select className="tl-input" disabled={checked} value={chosen} aria-label={pick(lang, left)} onChange={(event) => { const next = (Array.isArray(answer) ? (answer as number[]).slice() : columns.lefts.map(() => -1)); next[leftIndex] = Number(event.target.value); onAnswer(next); }}>
                  <option value={-1}>…</option>
                  {perm.map((rightIndex) => <option key={rightIndex} value={rightIndex}>{pick(lang, columns.rights[rightIndex])}</option>)}
                </select>
              </div>
            );
          })}
          {(question.type === 'mcq' || question.type === 'multi') && options.map((option, optionIndex) => {
            const on = question.type === 'multi' ? Array.isArray(answer) && (answer as number[]).includes(optionIndex) : answer === optionIndex;
            const correct = question.type === 'multi' ? Array.isArray(result?.mark) && (result?.mark as number[]).includes(optionIndex) : result?.mark === optionIndex;
            const tone = checked ? (correct ? ' right' : on ? ' wrong' : '') : '';
            return (
              <button key={optionIndex} type="button" className={`tl-opt tl-press${tone}`} aria-pressed={on} disabled={checked} onClick={() => {
                if (question.type === 'multi') {
                  const set = new Set<number>(Array.isArray(answer) ? (answer as number[]) : []);
                  if (set.has(optionIndex)) set.delete(optionIndex); else set.add(optionIndex);
                  onAnswer([...set].sort((left, right) => left - right));
                } else onAnswer(optionIndex);
              }}>
                <span className="tl-k">{String.fromCharCode(65 + optionIndex)}</span>
                <span>{pick(lang, option)}</span>
              </button>
            );
          })}
        </div>
        {result && <div className={`tl-feedback ${result.right ? 'ok' : 'no'}`} role="status"><b>{result.right ? praise || tw(lang, 'right') : tw(lang, 'wrong')}</b> {named(result.explain, name)}</div>}
      </section>
      <div className="tl-footer">
        {checked ? (
          <button type="button" className="tl-btn tl-btn-go" onClick={onNext}>{`${index < total - 1 ? tw(lang, 'next') : tw(lang, 'finish')} →`}</button>
        ) : (
          <button type="button" className="tl-btn tl-btn-ink" disabled={busy} onClick={onCheck}>{busy ? tw(lang, 'checking') : tw(lang, 'check')}</button>
        )}
      </div>
    </>
  );
}
