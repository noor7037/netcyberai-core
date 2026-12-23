// The Tech & AI Lab course as one child sees it (C660): one class of the syllabus, in teaching order, built on the
// server from the catalogue the parent's choices leave visible. The phone receives only these cards, never the whole
// catalogue of 325 lessons.

import { AREAS, areaOfStrand, type AreaId } from './areas';
import { MILESTONE_BADGES, unitBadges } from './badges';
import type { CourseCatalog, LessonSummary, Localized, TechProgress, UnitSummary } from './types';

export const CLASSES = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export type LessonCard = { key: string; title: Localized; question: Localized | null; minutes: number; area: AreaId; home: number };
export type LabCard = { id: string; level: string; name: Localized };
export type AreaCard = { id: AreaId; keys: string[]; from: number | null };

type Row = { lesson: LessonSummary; unit: UnitSummary };

function rowsOf(catalog: CourseCatalog): Map<string, Row> {
  return new Map(catalog.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.key, { lesson, unit }] as const)));
}

function card({ lesson, unit }: Row): LessonCard {
  return { key: lesson.key, title: lesson.title, question: lesson.question, minutes: lesson.minutes, area: areaOfStrand(unit.strand), home: lesson.home };
}

function cards(rows: Map<string, Row>, keys: readonly string[]): LessonCard[] {
  return keys.flatMap((key) => {
    const row = rows.get(key);
    return row ? [card(row)] : [];
  });
}

// The lessons of one class, in teaching order. Nursery to UKG have no plan of their own: they read the Class 1 and 2
// lessons that were written for them too.
function planOf(catalog: CourseCatalog, rows: Map<string, Row>, level: number): LessonCard[] {
  const { classes } = catalog.syllabus;
  if (level >= 1) return cards(rows, classes[String(level)]?.lessons ?? []);
  return cards(rows, [...(classes['1']?.lessons ?? []), ...(classes['2']?.lessons ?? [])].filter((key) => rows.get(key)?.lesson.classes.includes(level)));
}

// An area with nothing in this class (there are a few) shows the nearest class that has it: the one below first, so a
// child is never handed something harder by mistake.
function nearest(level: number, has: (at: number) => boolean): number | null {
  for (let at = level; at >= 1; at -= 1) if (has(at)) return at;
  for (let at = Math.max(1, level + 1); at <= 12; at += 1) if (has(at)) return at;
  return null;
}

function inArea(catalog: CourseCatalog, rows: Map<string, Row>, level: number, area: AreaId): { cards: LessonCard[]; from: number | null } {
  const of = (at: number) => planOf(catalog, rows, at).filter((lesson) => lesson.area === area);
  const own = of(level);
  if (own.length) return { cards: own, from: null };
  const from = nearest(level, (at) => of(at).length > 0);
  return { cards: from == null ? [] : of(from), from };
}

export type CourseView = {
  classLevel: number;
  theme: Localized | null;
  goal: Localized | null;
  project: { text: Localized; key: string | null } | null;
  lessons: LessonCard[];
  ahead: LessonCard[];
  starter: LessonCard[];
  areas: AreaCard[];
  badges: { id: string; emoji: string; name: Localized }[];
};

export function visibleAreas(catalog: CourseCatalog): AreaId[] {
  const on = new Set(catalog.units.map((unit) => areaOfStrand(unit.strand)));
  return AREAS.filter((area) => on.has(area.id)).map((area) => area.id);
}

export function courseView(catalog: CourseCatalog, classLevel: number, progress: TechProgress): CourseView {
  const rows = rowsOf(catalog);
  const plan = catalog.syllabus.classes[String(Math.max(1, classLevel))];
  const ids = visibleAreas(catalog);
  const byArea = ids.map((id) => ({ id, ...inArea(catalog, rows, classLevel, id) }));
  const own = planOf(catalog, rows, classLevel);
  // A parent may choose only areas this class has nothing in: then the nearest class's lessons of those areas.
  const lessons = own.length ? own : byArea.flatMap((area) => area.cards);
  const seen = new Set(lessons.map((lesson) => lesson.key));
  const ahead: LessonCard[] = [];
  for (let at = Math.max(1, classLevel + 1); at <= 12 && ahead.length < 3; at += 1) {
    ahead.push(...planOf(catalog, rows, at).filter((lesson) => !seen.has(lesson.key) && !progress.done[lesson.key]).slice(0, 3 - ahead.length));
  }
  const levels = new Set(lessons.map((lesson) => lesson.key.slice(0, 2)));
  const units = unitBadges(catalog).filter((badge) => levels.has(badge.id.slice(5, 7)) || progress.badges.includes(badge.id));
  return {
    classLevel,
    theme: plan?.theme ?? null,
    goal: plan?.goal ?? null,
    project: plan ? { text: plan.project, key: plan.lesson && rows.has(plan.lesson) ? plan.lesson : null } : null,
    lessons,
    ahead,
    starter: classLevel >= 3 ? cards(rows, catalog.syllabus.starter) : [],
    areas: byArea.map((area) => ({ id: area.id, keys: area.cards.map((lesson) => lesson.key), from: area.from })),
    badges: [...MILESTONE_BADGES, ...units].map((badge) => ({ id: badge.id, emoji: badge.emoji, name: badge.name })),
  };
}

// Lessons per class and topic, for the parent's cards.
export function lessonCounts(catalog: CourseCatalog): Record<string, Partial<Record<AreaId, number>>> {
  const rows = rowsOf(catalog);
  return Object.fromEntries(CLASSES.map((level) => [String(level), planOf(catalog, rows, level).reduce<Partial<Record<AreaId, number>>>((sum, lesson) => ({ ...sum, [lesson.area]: (sum[lesson.area] ?? 0) + 1 }), {})]));
}

export type AreaView = { area: AreaId; classLevel: number; from: number | null; lessons: LessonCard[]; ahead: LessonCard[]; aheadClass: number | null; basics: LessonCard[]; labs: LabCard[] };

// `labUse` (catalog.ts): how many lessons of each strand use each lab. A lab belongs to the areas that lean on it, not to
// one a single lesson borrows it for.
export function areaView(catalog: CourseCatalog, classLevel: number, area: AreaId, labUse: Record<string, Record<string, number>>): AreaView {
  const rows = rowsOf(catalog);
  const { cards: lessons, from } = inArea(catalog, rows, classLevel, area);
  const at = from ?? Math.max(1, classLevel);
  const of = (level: number) => planOf(catalog, rows, level).filter((lesson) => lesson.area === area && !lessons.some((mine) => mine.key === lesson.key));
  const aheadClass = CLASSES.find((level) => level > at && of(level).length > 0) ?? null;
  const level = `L${at <= 5 ? 1 : at <= 8 ? 2 : 3}`;
  const labs = catalog.labs
    .filter((lab) => lab.level === level && !SHARED_LABS.has(lab.id))
    .filter((lab) => {
      const use = Object.entries(labUse[lab.id] ?? {}).reduce<Partial<Record<AreaId, number>>>((sum, [strand, n]) => ({ ...sum, [areaOfStrand(strand)]: (sum[areaOfStrand(strand)] ?? 0) + n }), {});
      return (use[area] ?? 0) >= 2 || (use[area] ?? 0) === Math.max(0, ...Object.values(use)) && (use[area] ?? 0) > 0;
    })
    .map((lab) => ({ id: lab.id, level: lab.level, name: catalog.syllabus.labs[lab.id] ?? lab.id }));
  return {
    area,
    classLevel,
    from,
    lessons,
    ahead: aheadClass == null ? [] : of(aheadClass),
    aheadClass,
    basics: CLASSES.filter((level) => level >= 1 && level < at).flatMap(of),
    labs,
  };
}

// The one viewer many different lessons share shows nothing of its own when opened alone.
const SHARED_LABS = new Set(['seq-flow']);

// Which lesson the button at the end opens. `via` says how the child came: the starter pack, one area, or (none) the
// class plan. Always the first one after this lesson that is not passed yet; within an area it carries on into the next
// class. Null when that list is finished: the course page then says what is next.
export function lessonAfter(catalog: CourseCatalog, key: string, classLevel: number, via: AreaId | 'start' | null, progress: TechProgress): LessonSummary | null {
  const rows = rowsOf(catalog);
  const here = rows.get(key);
  if (!here) return null;
  const list = (() => {
    if (via === 'start') return cards(rows, catalog.syllabus.starter);
    if (via) return CLASSES.filter((level) => level >= Math.max(1, here.lesson.home)).flatMap((level) => planOf(catalog, rows, level)).filter((lesson) => lesson.area === via);
    const mine = planOf(catalog, rows, classLevel);
    return mine.some((lesson) => lesson.key === key) ? mine : planOf(catalog, rows, here.lesson.home);
  })();
  const at = list.findIndex((lesson) => lesson.key === key);
  const open = (lesson: LessonCard) => lesson.key !== key && !progress.done[lesson.key];
  const found = list.slice(at + 1).find(open) ?? (via ? undefined : list.find(open));
  return found ? rows.get(found.key)?.lesson ?? null : null;
}
