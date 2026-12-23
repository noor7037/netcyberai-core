// C660: the class-by-class syllabus, the eight topics a parent chooses from, and which lesson comes next.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREAS, areasOn, strandsOffFor, toggleArea } from '@/lib/family/tech/areas';
import { techlabToBlocks } from '@/lib/family/tech/blocks';
import { courseCatalog, labUse, lessonById } from '@/lib/family/tech/catalog';
import { areaView, courseView, lessonAfter } from '@/lib/family/tech/course';
import { cleanSettings, visibleCatalog } from '@/lib/family/tech/settings';
import { STRAND_IDS } from '@/lib/family/tech/strands';
import { EMPTY_PROGRESS, type Localized, type TechProgress } from '@/lib/family/tech/types';

const catalog = courseCatalog();
const lessons = catalog.units.flatMap((unit) => unit.lessons);
const byKey = new Map(lessons.map((lesson) => [lesson.key, lesson]));
const plans = Object.entries(catalog.syllabus.classes).map(([level, plan]) => ({ level: Number(level), ...plan }));
const passed = (...keys: string[]): TechProgress => ({ ...EMPTY_PROGRESS, done: Object.fromEntries(keys.map((key) => [key, { stars: 3, best: 100, xp: 20 }])) });
const only = (...ids: (typeof AREAS)[number]['id'][]) => visibleCatalog(catalog, { courseClass: null, strandsOff: strandsOffFor(ids) });
const inThree = (value: Localized | undefined) => typeof value === 'object' && !!value.en?.trim() && !!value.hinglish?.trim() && !!value.hi?.trim() && /[ऀ-ॿ]/.test(value.hi) && !/[ऀ-ॿ]/.test(value.en + value.hinglish);

describe('the syllabus', () => {
  it('teaches every lesson once, in a class it was written for', () => {
    const planned = plans.flatMap((plan) => plan.lessons);
    expect(plans.map((plan) => plan.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect([...planned].sort()).toEqual(lessons.map((lesson) => lesson.key).sort());
    for (const plan of plans) for (const key of plan.lessons) expect(byKey.get(key)?.classes, key).toContain(plan.level);
  });

  it('puts what a lesson needs before it, wherever that class could have learnt it', () => {
    const at = new Map(plans.flatMap((plan) => plan.lessons.map((key, index) => [key, plan.level * 1000 + index] as const)));
    for (const plan of plans) for (const key of plan.lessons) for (const need of byKey.get(key)!.prereq) {
      if (Math.min(...(byKey.get(need)?.classes ?? [99])) > plan.level) continue;
      expect(at.get(need)!, `${key} needs ${need}`).toBeLessThan(at.get(key)!);
    }
  });

  it('gives every class a question, a goal and a project, and every lab a name, in all three languages', () => {
    for (const plan of plans) {
      for (const value of [plan.theme, plan.goal, plan.project]) expect(inThree(value), `Class ${plan.level}: ${JSON.stringify(value)}`).toBe(true);
      if (plan.lesson) expect(plan.lessons).toContain(plan.lesson);
    }
    for (const lab of catalog.labs) expect(catalog.syllabus.labs[lab.id], lab.id).toBeTruthy();
    for (const key of catalog.syllabus.starter) expect(byKey.get(key), key).toBeTruthy();
  });

  it('shows no two classes the same course', () => {
    const seen = plans.map((plan) => courseView(catalog, plan.level, EMPTY_PROGRESS).lessons.map((lesson) => lesson.key).join());
    expect(new Set(seen).size).toBe(12);
  });
});

describe('the topics a parent chooses from', () => {
  it('cover every strand once, with a name and a line in all three languages', () => {
    expect(AREAS.flatMap((area) => area.strands).sort()).toEqual([...STRAND_IDS].sort());
    expect(AREAS).toHaveLength(8);
    for (const area of AREAS) expect(area.name && inThree(area.line), area.id).toBe(true);
  });

  it('one tap picks only that topic, a second adds, and none left is everything again', () => {
    expect(toggleArea([], 'ai')).toEqual(['ai']);
    expect(toggleArea(['ai'], 'safety')).toEqual(['ai', 'safety']);
    expect(toggleArea(['ai', 'safety'], 'ai')).toEqual(['safety']);
    expect(toggleArea(['ai'], 'ai')).toEqual([]);
    expect(toggleArea(AREAS.slice(1).map((area) => area.id), AREAS[0].id)).toEqual([]);
  });

  it('is stored as switched-off strands the settings route accepts, and read back the same', () => {
    for (const area of AREAS) {
      const off = strandsOffFor([area.id]);
      expect(cleanSettings({ courseClass: null, strandsOff: off })?.strandsOff).toEqual(off);
      expect(off.length).toBeLessThan(15);
      expect(areasOn(off)).toEqual([area.id]);
    }
    expect(strandsOffFor([])).toEqual([]);
    expect(areasOn(['web'])).toContain('internet'); // saved strand by strand before C660
  });

  it('one topic alone gives a child of any class lessons of that topic only', () => {
    for (const area of AREAS) for (const level of [-2, 1, 4, 7, 11, 12]) {
      const view = courseView(only(area.id), level, EMPTY_PROGRESS);
      expect(view.lessons.length, `${area.id} in ${level}`).toBeGreaterThan(0);
      expect(view.lessons.every((lesson) => lesson.area === area.id)).toBe(true);
      expect(view.areas.map((item) => item.id)).toEqual([area.id]);
    }
  });

  it('shows a topic page with its lessons, its own labs and the way back and on', () => {
    const view = areaView(catalog, 7, 'ai', labUse());
    expect(view.lessons.every((lesson) => lesson.area === 'ai' && lesson.home === 7)).toBe(true);
    expect(view.basics.every((lesson) => lesson.home < 7)).toBe(true);
    expect(view.aheadClass).toBe(8);
    expect(view.labs.map((lab) => lab.id)).toContain('ai-lab');
  });

  it('has new lessons for every topic in every class, and falls back to the class below when a choice leaves none (C662)', () => {
    for (const area of AREAS) for (const plan of plans) expect(areaView(catalog, plan.level, area.id, labUse()).from, `${area.id} in Class ${plan.level}`).toBeNull();
    const thin = { ...catalog, units: catalog.units.map((unit) => ({ ...unit, lessons: unit.lessons.filter((lesson) => !(lesson.home === 11 && unit.strand === 'hw') && !(lesson.home === 11 && unit.strand === 'os')) })) };
    expect(areaView(thin, 11, 'computer', labUse()).from).toBe(10);
  });
});

describe('the idea lab (C662)', () => {
  it('has an activity for every lesson that opens it, and the lesson checks for that same one', () => {
    const page = readFileSync('content/tech/labs/L2/idea-lab.html', 'utf8');
    const modes = new Set([...page.matchAll(/^ (\w+):\{kind:'/gm)].map((match) => match[1]));
    const using = lessons.map((lesson) => lessonById(lesson.key)!).filter((lesson) => lesson.play?.lab === 'idea-lab');
    expect(using.length).toBeGreaterThanOrEqual(21);
    for (const lesson of using) {
      const mode = (lesson.play!.config as { mode: string }).mode;
      expect(modes, lesson.id).toContain(mode);
      expect(lesson.try?.questions?.find((question) => question.type === 'lab-check')?.answer, lesson.id).toEqual({ lab: 'idea-lab', event: 'mission:complete', mode });
      expect(lesson.around, lesson.id).toBeTruthy();
    }
    expect(new Set(using.map((lesson) => (lesson.play!.config as { mode: string }).mode)).size).toBe(modes.size);
  });
});

describe('Nursery to UKG', () => {
  it('go to Class 1 before Class 2 for a missing topic and for what comes next', () => {
    expect(courseView(only('data'), 0, EMPTY_PROGRESS).lessons.map((lesson) => lesson.home)).toEqual([1]);
    expect(courseView(catalog, 0, EMPTY_PROGRESS).ahead[0].home).toBe(1);
  });
});

describe('the next lesson', () => {
  const seven = catalog.syllabus.classes['7'].lessons;
  it('follows the class plan and skips what is passed', () => {
    expect(lessonAfter(catalog, seven[0], 7, null, passed(seven[0], seven[1]))?.key).toBe(seven[2]);
    expect(lessonAfter(catalog, seven[seven.length - 1], 7, null, passed(...seven.slice(1)))?.key).toBe(seven[0]);
    expect(lessonAfter(catalog, seven[0], 7, null, passed(...seven))).toBeNull();
  });

  it('stays in the topic, then goes on to its next class; and stays in the starter pack', () => {
    const ai = areaView(catalog, 7, 'ai', labUse());
    expect(lessonAfter(catalog, ai.lessons[0].key, 7, 'ai', EMPTY_PROGRESS)?.key).toBe(ai.lessons[1].key);
    expect(lessonAfter(catalog, ai.lessons[ai.lessons.length - 1].key, 7, 'ai', EMPTY_PROGRESS)?.key).toBe(ai.ahead[0].key);
    const { starter } = catalog.syllabus;
    expect(lessonAfter(catalog, starter[0], 9, 'start', EMPTY_PROGRESS)?.key).toBe(starter[1]);
    expect(lessonAfter(catalog, starter[starter.length - 1], 9, 'start', EMPTY_PROGRESS)).toBeNull();
  });

  it('never opens a lesson of a topic the parent switched off', () => {
    const ai = only('ai');
    const first = courseView(ai, 7, EMPTY_PROGRESS).lessons[0];
    expect(courseView(ai, 7, EMPTY_PROGRESS).lessons.some((lesson) => lesson.key === lessonAfter(ai, first.key, 7, null, EMPTY_PROGRESS)?.key)).toBe(true);
  });
});

describe('village and city examples', () => {
  const withPlaces = lessons.filter((lesson) => lessonById(lesson.key)?.around);
  it('come in pairs, in all three languages, for every Class 1 and 2 lesson and the starter pack', () => {
    for (const lesson of withPlaces) {
      const around = lessonById(lesson.key)!.around!;
      for (const value of [around.village, around.city]) expect(inThree(value), `${lesson.key}: ${JSON.stringify(value)}`).toBe(true);
    }
    const has = new Set(withPlaces.map((lesson) => lesson.key));
    for (const key of [...catalog.syllabus.classes['1'].lessons, ...catalog.syllabus.classes['2'].lessons, ...catalog.syllabus.starter]) expect(has.has(key), key).toBe(true);
  });

  it('are read aloud, by the server voice too, and never hold a name', () => {
    const lesson = lessonById(catalog.syllabus.starter[0])!;
    const block = techlabToBlocks(lesson, 'en').find((item) => (item as { id?: string }).id === `${lesson.id}.around`);
    expect(JSON.stringify(block)).toContain('In a village');
    for (const { key } of withPlaces) expect(JSON.stringify(lessonById(key)!.around)).not.toContain('{{');
  });
});
