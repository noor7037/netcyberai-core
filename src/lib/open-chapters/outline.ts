import { readFileSync } from 'node:fs';
import path from 'node:path';

// What an open chapter's page prints from the chapter file itself (C711), read while the site is built, so the page
// always says what the chapter holds.
type Said = { en: string };
type Step = { type: string; points?: Said[]; lab?: string };
type ChapterFile = {
  title: Said;
  number: number;
  minutes: number;
  big_idea: Said;
  outcomes: Said[];
  topics: { title: Said; steps: Step[] }[];
};

export interface ChapterOutline {
  title: string;
  number: number;
  minutes: number;
  bigIdea: string;
  outcomes: string[];
  labs: number;
  topics: { title: string; points: string[] }[];
}

// Chemical equations stand between double braces for the reader to typeset; a page of text prints them as they are.
const plain = (s: Said) => s.en.replace(/\{\{eq:([^}]+)\}\}/g, (_all, eq: string) => eq).trim();

export function chapterOutline(file: string): ChapterOutline {
  const c = JSON.parse(readFileSync(path.join(process.cwd(), 'reader/content', `${file}.json`), 'utf8')) as ChapterFile;
  const steps = c.topics.flatMap((t) => t.steps);
  return {
    title: plain(c.title),
    number: c.number,
    minutes: c.minutes,
    bigIdea: plain(c.big_idea),
    outcomes: c.outcomes.map(plain),
    labs: new Set(steps.flatMap((s) => (s.lab ? [s.lab] : []))).size,
    topics: c.topics.map((t) => ({ title: plain(t.title), points: (t.steps.find((s) => s.type === 'keypoints')?.points ?? []).map(plain) })),
  };
}
