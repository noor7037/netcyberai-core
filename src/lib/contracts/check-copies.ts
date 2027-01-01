import type { MarkingQuestion, MarkingSetup } from './marking';

// "Check copies" in four steps (C684): the class and subject, the question paper, the copies, approve. What the first
// two steps show; the last two are the scan screen and the marking screen (src/lib/contracts/marking.ts).

// A paper of this class and subject that still waits for its marks: one the office made, or a class test begun.
export type CheckPaper = {
  paperId: string;
  examName: string;
  date: string | null;
  classTest: boolean;
  questions: number; // saved so far
  copies: number; // children whose copy is in
  ready: number; // marked with nothing to look at
  needs: number; // marked, and a person must look
};
// A class and subject whose marks this person may enter.
export type CheckPlace = { classId: string; className: string; subjectId: string; subjectName: string; own: boolean; papers: CheckPaper[] };

export type CheckScreen = {
  places: CheckPlace[]; // own subjects first, then the rest of the classes they may mark for, in class order
  part: { key: string; name: string }; // the written part of the school's scheme: what a class test's marks count as
  ai: { on: boolean; why: 'no_limit' | 'switched_off' | 'no_provider' | null };
};

export type StartClassTestInput = { classId: string; subjectId: string; name?: string; setup: MarkingSetup; questions: Omit<MarkingQuestion, 'questionId'>[] };

// A question paper's photos: one page a request, so a page answers while the next is read.
export const PAPER_PAGES_MAX = 8;
export const PAPER_NAME_MAX = 60;

// How a step is shown in the strip at the top of each of the four screens.
export const CHECK_STEPS = ['class', 'paper', 'copies', 'approve'] as const;
export type CheckStep = (typeof CHECK_STEPS)[number];
