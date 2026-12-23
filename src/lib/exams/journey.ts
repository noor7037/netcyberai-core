import type { PaperSummary } from './exams';

// One exam's journey (C578): Plan, Papers, Check copies, Review, Publish, Report cards. Where an exam stands is worked
// out from its papers alone (how many are made, how many children have a mark, whether the class is published): nothing
// is stored and nothing is guessed. Plain functions, so the list, the exam's own sections and the tests read one rule.

export const STEP_IDS = ['plan', 'papers', 'check', 'review', 'publish', 'reports'] as const;
export type StepId = (typeof STEP_IDS)[number];
export type StepState = 'done' | 'current' | 'todo';

export type JourneyPaper = Pick<PaperSummary, 'classId' | 'roll' | 'entered' | 'published' | 'hasMarks'>;
export type Journey = {
  steps: { id: StepId; state: StepState }[];
  current: StepId;
  papers: number;
  papersComplete: number; // every child on the roll has a mark, absent or exempt
  entered: number; // children with a mark, over all the papers
  roll: number; // children on the rolls, over all the papers
  classes: number;
  classesPublished: number;
};

export const paperComplete = (p: Pick<PaperSummary, 'roll' | 'entered'>): boolean => p.roll > 0 && p.entered >= p.roll;

export function examJourney(papers: readonly JourneyPaper[]): Journey {
  const classIds = [...new Set(papers.map((p) => p.classId))];
  const classesPublished = classIds.filter((id) => papers.some((p) => p.classId === id && p.published)).length;
  const allPublished = classIds.length > 0 && classesPublished === classIds.length;
  const complete = papers.filter(paperComplete).length;
  const checked = papers.length > 0 && complete === papers.length;
  const state = (id: StepId): StepState => {
    switch (id) {
      case 'plan':
        return 'done';
      case 'papers':
        return papers.length ? 'done' : 'current';
      case 'check':
        return !papers.length ? 'todo' : checked ? 'done' : 'current';
      case 'review':
        return allPublished ? 'done' : checked ? 'current' : 'todo';
      case 'publish':
        return allPublished ? 'done' : classesPublished > 0 ? 'current' : 'todo';
      case 'reports':
        return allPublished || classesPublished > 0 ? 'current' : 'todo';
    }
  };
  const steps = STEP_IDS.map((id) => ({ id, state: state(id) }));
  const current = (steps.find((s) => s.state === 'current') ?? steps[steps.length - 1]).id;
  return {
    steps,
    current,
    papers: papers.length,
    papersComplete: complete,
    entered: papers.reduce((n, p) => n + p.entered, 0),
    roll: papers.reduce((n, p) => n + p.roll, 0),
    classes: classIds.length,
    classesPublished,
  };
}

export const isPublishedExam = (papers: readonly JourneyPaper[]): boolean => {
  const j = examJourney(papers);
  return j.classes > 0 && j.classesPublished === j.classes;
};

// The filters of the exams list (?show=): kept here, not in the client file that draws the list, so the page can read them.
export const EXAM_SHOWS = ['all', 'open', 'published'] as const;
export type ExamShow = (typeof EXAM_SHOWS)[number];
