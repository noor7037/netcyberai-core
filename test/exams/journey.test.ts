import { describe, expect, it } from 'vitest';
import { examJourney, isPublishedExam, type JourneyPaper } from '@/lib/exams/journey';

const paper = (over: Partial<JourneyPaper> = {}): JourneyPaper => ({ classId: 'c1', roll: 30, entered: 0, published: false, hasMarks: false, ...over });
const states = (papers: JourneyPaper[]) => Object.fromEntries(examJourney(papers).steps.map((s) => [s.id, s.state]));

describe('examJourney', () => {
  it('an exam with no paper is waiting for its papers', () => {
    const j = examJourney([]);
    expect(j.current).toBe('papers');
    expect(states([])).toEqual({ plan: 'done', papers: 'current', check: 'todo', review: 'todo', publish: 'todo', reports: 'todo' });
  });
  it('papers made, no copy checked: checking is next', () => {
    expect(states([paper()])).toMatchObject({ papers: 'done', check: 'current', review: 'todo' });
    expect(examJourney([paper()]).current).toBe('check');
  });
  it('partly checked is still checking, and counts the children', () => {
    const j = examJourney([paper({ entered: 30, hasMarks: true }), paper({ entered: 10, hasMarks: true })]);
    expect(j.current).toBe('check');
    expect(j).toMatchObject({ papers: 2, papersComplete: 1, entered: 40, roll: 60 });
  });
  it('every paper complete: review is next', () => {
    expect(states([paper({ entered: 30 })])).toMatchObject({ check: 'done', review: 'current', publish: 'todo' });
  });
  it('published: report cards are next', () => {
    const p = [paper({ entered: 30, published: true })];
    expect(states(p)).toMatchObject({ review: 'done', publish: 'done', reports: 'current' });
    expect(isPublishedExam(p)).toBe(true);
  });
  it('one class published of two: publishing is still open', () => {
    const p = [paper({ entered: 30, published: true }), paper({ classId: 'c2', entered: 30 })];
    expect(states(p).publish).toBe('current');
    expect(isPublishedExam(p)).toBe(false);
    expect(examJourney(p)).toMatchObject({ classes: 2, classesPublished: 1 });
  });
  it('a paper with an empty roll is never complete', () => {
    expect(states([paper({ roll: 0 })]).check).toBe('current');
  });
});
