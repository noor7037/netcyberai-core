import { describe, expect, it } from 'vitest';
import { schoolStudyOf, schoolSyllabusSubjects } from '@/lib/family/school';
import type { SchoolSyllabus } from '@/lib/contracts/school-link';

// C720: a linked child's Study tabs hold every subject the school wrote chapters for, in the school's own words: a state
// board's language, a name in the state's script, a subject taught in parts. A name the app does not know gives no tab.

const chapter = (title: string, topics: string[] = []) => ({ title, topics });
const SCHOOL: SchoolSyllabus = {
  subjects: [
    { name: 'मराठी', chapters: [chapter('छत्रपती शिवाजी महाराज')] },
    { name: 'Algebra', chapters: [chapter('Quadratic equations', ['Roots'])] },
    { name: 'Geometry', chapters: [chapter('Similarity')] },
    { name: 'General Science', chapters: [chapter('Gravitation')] },
    { name: 'Tamil', chapters: [] },
    { name: 'Abacus', chapters: [chapter('Beads')] },
  ],
  tonight: [{ subject: 'History and Civics', topic: 'The Maratha navy', chapter: null }],
};

describe('the school’s own subjects in Study', () => {
  it('each gets its tab when it has chapters or was taught today, whatever its script or name', () => {
    expect(schoolSyllabusSubjects(SCHOOL).sort()).toEqual(['history', 'marathi', 'mathematics', 'science']);
    expect(schoolSyllabusSubjects(null)).toEqual([]);
  });

  it('a subject taught in parts shows every part’s chapters, each under the school’s name for the part', () => {
    expect(schoolStudyOf(SCHOOL, 'mathematics').chapters).toEqual([
      { title: 'Algebra: Quadratic equations', topics: ['Roots'] },
      { title: 'Geometry: Similarity', topics: [] },
    ]);
  });

  it('a subject with one part keeps its titles as the school wrote them; one with none says so', () => {
    expect(schoolStudyOf(SCHOOL, 'marathi').chapters).toEqual([{ title: 'छत्रपती शिवाजी महाराज', topics: [] }]);
    expect(schoolStudyOf(SCHOOL, 'tamil')).toEqual({ chapters: null, tonight: [] });
    expect(schoolStudyOf(SCHOOL, 'history')).toEqual({ chapters: null, tonight: SCHOOL.tonight });
    expect(schoolStudyOf(null, 'science')).toEqual({ chapters: null, tonight: [] });
  });
});
